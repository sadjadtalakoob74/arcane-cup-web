/* Arcane Cup — Online Multiplayer (Supabase Realtime Presence & Broadcast).
 * Server-matched ranked Quick Match (with unranked AI fallback) + Friend Rooms.
 * Phase 2: Host-authoritative real-time state sync (30Hz) + Guest remote input (up to 30Hz) + discrete events + rematch.
 */
(() => {
  'use strict';

  const ROOM_PREFIX = 'arcane_mp_room_';
  const RANKED_PREFIX = 'arcane_ranked_';
  const MATCH_FALLBACK_MS = 18000;
  const STAGES = ['emerald', 'frost', 'volcano', 'crypt'];
  const FACTIONS = ['wizards', 'necromancers', 'elves', 'barbarians', 'avengers', 'hogwarts'];

  function getSupabase() {
    const sb = typeof window !== 'undefined' && window.ArcaneSupabase;
    if (!sb || !sb.enabled || !sb.client) return null;
    return sb;
  }

  function getLocalId() {
    try {
      const k = 'arcaneCup.mpPeerId';
      let id = sessionStorage.getItem(k);
      if (!id) {
        id = 'mp_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        sessionStorage.setItem(k, id);
      }
      return id;
    } catch (_) {
      return 'mp_' + Math.random().toString(36).slice(2, 10);
    }
  }

  function searchId() {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function normalizeCode(raw) {
    return String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  }

  function pickRandomStage() {
    return STAGES[(Math.random() * STAGES.length) | 0];
  }

  function pickRandomOtherFaction(myFaction) {
    const pool = FACTIONS.filter((id) => id !== myFaction);
    return pool[(Math.random() * pool.length) | 0] || 'necromancers';
  }

  const peerId = getLocalId();
  let quickSearch = null;
  let rankedSearchId = null;
  let roomEpoch = 0;
  let roomChannel = null;
  let activeRoomId = null;
  let activeRole = null; // 'host' | 'guest'
  let matchTicket = null;
  let fallbackTimer = null;
  let joinTimeoutTimer = null;
  let roomRetryTimer = null;
  let matched = false;
  let handlers = {};
  let lastStateSent = 0;
  let lastInputSent = 0;
  let heartbeatTimer = null;
  let rankedHeartbeatTimer = null;
  let lastPeerSeenMs = 0;
  let peerWarned = false;

  function clearTimers() {
    if (fallbackTimer) { clearTimeout(fallbackTimer); fallbackTimer = null; }
    if (joinTimeoutTimer) { clearTimeout(joinTimeoutTimer); joinTimeoutTimer = null; }
    if (roomRetryTimer) { clearInterval(roomRetryTimer); roomRetryTimer = null; }
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    stopRankedHeartbeat();
    lastPeerSeenMs = 0;
    peerWarned = false;
  }

  function markPeerAlive() {
    lastPeerSeenMs = Date.now();
    if (peerWarned) {
      peerWarned = false;
      if (handlers.onPeerStatus) handlers.onPeerStatus('connected');
    }
  }

  function startHeartbeat() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    lastPeerSeenMs = Date.now();
    peerWarned = false;
    heartbeatTimer = setInterval(() => {
      if (!roomChannel || !matched) return;
      try {
        broadcastMatch(roomChannel, 'mp_ping', { peerId, t: Date.now() });
      } catch (_) {}
      const silentMs = Date.now() - lastPeerSeenMs;
      if (silentMs >= 12000) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
        if (handlers.onPeerLeft) handlers.onPeerLeft({ reason: 'timeout' });
      } else if (silentMs >= 4500 && !peerWarned) {
        peerWarned = true;
        if (handlers.onPeerStatus) handlers.onPeerStatus('reconnecting');
      }
    }, 1500);
  }

  function stopRankedHeartbeat() {
    if (rankedHeartbeatTimer) { clearInterval(rankedHeartbeatTimer); rankedHeartbeatTimer = null; }
  }

  function settleRankedRoom(keepResult) {
    const search = rankedSearchId;
    rankedSearchId = null;
    stopRankedHeartbeat();
    if (search && !keepResult) getSupabase()?.rankedRpc('cancel', { p_search: search }).catch(() => {});
  }

  function cleanupChannel(ch) {
    if (!ch) return;
    const sb = getSupabase();
    try { ch.untrack(); } catch (_) {}
    try {
      if (sb && sb.client && typeof sb.client.removeChannel === 'function') {
        sb.client.removeChannel(ch);
      } else if (typeof ch.unsubscribe === 'function') {
        ch.unsubscribe();
      }
    } catch (_) {}
  }

  function leave() {
    roomEpoch++;
    clearTimers();
    if (quickSearch) { quickSearch.cancel(); quickSearch = null; }
    settleRankedRoom(false);
    cleanupChannel(roomChannel);
    roomChannel = null;
    activeRoomId = null;
    activeRole = null;
    matchTicket = null;
    matched = false;
    lastStateSent = lastInputSent = -Infinity;
    handlers = {};
  }

  function bindRoomChannel(roomId, role, cb, ranked = false) {
    const sb = getSupabase();
    if (!sb) return null;
    cleanupChannel(roomChannel);
    activeRoomId = roomId;
    activeRole = role;
    handlers = cb || {};

    const ch = sb.client.channel((ranked ? RANKED_PREFIX : ROOM_PREFIX) + roomId, {
      config: {
        private: ranked,
        broadcast: { self: false, ack: false },
        presence: ranked ? { enabled: false } : { key: peerId },
      },
    });

    const activeMessage = (payload) => ch === roomChannel && matched &&
      (!matchTicket || payload?.roomTicket === matchTicket);
    ch.on('broadcast', { event: 'mp_state' }, ({ payload }) => {
      if (role !== 'guest' || !activeMessage(payload)) return;
      markPeerAlive();
      if (handlers.onState && payload) handlers.onState(payload);
    });

    ch.on('broadcast', { event: 'mp_input' }, ({ payload }) => {
      if (role !== 'host' || !activeMessage(payload)) return;
      markPeerAlive();
      if (handlers.onInput && payload) handlers.onInput(payload);
    });

    ch.on('broadcast', { event: 'mp_event' }, ({ payload }) => {
      if (role !== 'guest' || !activeMessage(payload)) return;
      markPeerAlive();
      if (handlers.onEvent && payload) handlers.onEvent(payload);
    });

    ch.on('broadcast', { event: 'mp_ping' }, ({ payload }) => {
      if (!activeMessage(payload)) return;
      markPeerAlive();
    });

    ch.on('broadcast', { event: 'mp_rematch' }, ({ payload }) => {
      if (ranked || !activeMessage(payload)) return;
      markPeerAlive();
      if (handlers.onRematch && payload) handlers.onRematch(payload);
    });

    ch.on('broadcast', { event: 'mp_leave' }, ({ payload }) => {
      if (!activeMessage(payload)) return;
      if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
      if (handlers.onPeerLeft) handlers.onPeerLeft(payload || { reason: 'left' });
    });

    // Note: Do NOT immediately disconnect on Presence 'leave' (brief socket hiccups cause false positives).
    // Heartbeat silence timeout (4.5s warning, 12s disconnect) + explicit 'mp_leave' handle real disconnects reliably.

    roomChannel = ch;
    return ch;
  }

  function startQuickMatch({ factionId, onStatus, onMatched, onError }) {
    leave();
    const myFaction = factionId || 'wizards';
    const sb = getSupabase();
    const fallback = () => {
      if (matched) return;
      leave();
      matched = true;
      onMatched?.({
        isBotFallback: true, role: 'host', roomId: null, hostFaction: myFaction,
        guestFaction: pickRandomOtherFaction(myFaction), stageId: pickRandomStage(), winGoals: 3, teamSize: 3,
      });
    };

    if (!sb?.rankedRpc || !globalThis.crypto?.getRandomValues) {
      onStatus?.('Searching for an unranked challenger…');
      fallbackTimer = setTimeout(fallback, 4000);
      return;
    }
    const id = searchId();
    let pollTimer;
    const search = quickSearch = {
      cancel() {
        clearTimeout(pollTimer);
        sb.rankedRpc('cancel', { p_search: id }).catch(() => {});
      },
    };
    const poll = async () => {
      try {
        const info = await sb.rankedRpc('queue', { p_search: id, p_faction: myFaction });
        if (quickSearch !== search) return;
        if (info.status === 'matched') {
          onStatus?.('Joining ranked room…');
          const ch = bindRoomChannel(info.roomId, info.role, {}, true);
          ch.subscribe((status) => {
            if (quickSearch !== search) return;
            if (status === 'SUBSCRIBED') {
              quickSearch = null;
              rankedSearchId = id;
              matched = true;
              clearTimers();
              onMatched?.({ ...info, isBotFallback: false, winGoals: 3, teamSize: 3 });
            } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') fallback();
          });
          return;
        }
        if (info.status === 'closed') { fallback(); return; }
        if (info.status === 'connecting') onStatus?.('Confirming matchup…');
        else if (info.status === 'busy') onStatus?.('Waiting for your previous match to close…');
        else onStatus?.(`🏆 ${info.trophies} · Searching within ±${info.range} trophies…`);
      } catch (_) {
        if (quickSearch !== search) return;
        onError?.('Ranked service unavailable. Trying again…');
      }
      if (quickSearch === search) pollTimer = setTimeout(poll, 800);
    };
    onStatus?.('Searching for nearby ranked rivals…');
    fallbackTimer = setTimeout(fallback, MATCH_FALLBACK_MS);
    poll();
  }

  function createPrivateRoom({ factionId, onReady, onMatched, onError }) {
    leave();
    const myFaction = factionId || 'wizards';
    const sb = getSupabase();

    if (!sb) {
      if (onError) onError('Online connection required for Friend Match.');
      return '';
    }

    const openRoom = (code) => {
      const clean = normalizeCode(code);
      if (clean.length < 6) {
        if (onError) onError('Could not load your player ID. Check your internet connection.');
        return;
      }
      const ch = bindRoomChannel(clean, 'host', {});
      let offer = null;
      const sendOffer = () => {
        if (ch === roomChannel && offer && canStream(ch)) {
          ch.send({ type: 'broadcast', event: 'room_start', payload: offer });
        }
      };
      const accept = () => {
        matchTicket = offer.sync ? offer.ticket : null;
        matched = true;
        clearTimers();
        onMatched?.(offer);
      };
      ch.on('broadcast', { event: 'room_join' }, ({ payload }) => {
        if (ch !== roomChannel || !payload?.peerId || payload.peerId === peerId) return;
        if (offer) {
          if (!matched && payload.peerId === offer.guestId) sendOffer();
          return;
        }
        offer = {
          isBotFallback: false,
          role: 'host',
          roomId: clean,
          hostId: peerId,
          guestId: payload.peerId,
          hostFaction: myFaction,
          guestFaction: payload.factionId || pickRandomOtherFaction(myFaction),
          stageId: pickRandomStage(),
          winGoals: 3,
          teamSize: 3,
          sync: payload.sync === 1 && typeof payload.ticket === 'string' && payload.ticket ? 1 : 0,
          ticket: payload.ticket,
        };
        sendOffer();
        if (!offer.sync) { accept(); return; }
        roomRetryTimer = setInterval(sendOffer, 500);
        joinTimeoutTimer = setTimeout(() => {
          if (ch !== roomChannel || matched) return;
          clearTimers();
          offer = null;
          onReady?.(clean);
        }, 12000);
      });
      ch.on('broadcast', { event: 'room_ready' }, ({ payload }) => {
        if (ch !== roomChannel || matched || !offer?.sync ||
            payload?.peerId !== offer.guestId || payload.ticket !== offer.ticket || payload.hostId !== peerId) return;
        accept();
      });

      ch.subscribe((status) => {
        if (ch !== roomChannel || matched) return;
        if (status === 'SUBSCRIBED') {
          ch.track({ peerId, role: 'host', factionId: myFaction }).catch(() => {});
          if (onReady) onReady(clean);
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (onError) onError('Could not create room. Check your internet connection.');
        }
      });
    };

    const epoch = roomEpoch;
    const cached = typeof sb.getFriendCode === 'function' ? sb.getFriendCode() : '';
    Promise.resolve(typeof sb.ensureFriendCode === 'function' ? sb.ensureFriendCode() : cached)
      .then((code) => {
        if (matched || epoch !== roomEpoch) return;
        openRoom(code || cached);
      })
      .catch(() => {
        if (epoch !== roomEpoch) return;
        if (cached) openRoom(cached);
        else if (onError) onError('Could not load your player ID. Check your internet connection.');
      });

    return cached;
  }

  function joinPrivateRoom({ code, factionId, onMatched, onError }) {
    const clean = normalizeCode(code);
    if (clean.length < 4) {
      if (onError) onError('Enter a valid Match ID (e.g. K7M9P2).');
      return;
    }
    const mine = getSupabase() && typeof getSupabase().getFriendCode === 'function'
      ? normalizeCode(getSupabase().getFriendCode())
      : '';
    if (mine && clean === mine) {
      if (onError) onError('That is your own ID. Ask your friend to enter it on their device.');
      return;
    }
    leave();
    const myFaction = factionId || 'wizards';
    const sb = getSupabase();
    if (!sb) {
      if (onError) onError('Online connection required to join a friend.');
      return;
    }

    const ch = bindRoomChannel(clean, 'guest', {});
    const ticket = `${peerId}_${roomEpoch}_${Math.random().toString(36).slice(2)}`;

    ch.on('broadcast', { event: 'room_start' }, ({ payload }) => {
      if (ch !== roomChannel || payload?.guestId !== peerId || (payload.sync && payload.ticket !== ticket)) return;
      if (payload.sync && canStream(ch)) ch.send({
        type: 'broadcast', event: 'room_ready',
        payload: { peerId, hostId: payload.hostId, ticket },
      });
      if (matched) return;
      matchTicket = payload.sync ? ticket : null;
      matched = true;
      clearTimers();
      const matchInfo = {
        isBotFallback: false,
        role: 'guest',
        roomId: clean,
        hostId: payload.hostId,
        guestId: peerId,
        hostFaction: payload.hostFaction,
        guestFaction: payload.guestFaction || myFaction,
        stageId: payload.stageId,
        winGoals: payload.winGoals || 3,
        teamSize: payload.teamSize || 3,
        sync: payload.sync,
      };
      if (onMatched) onMatched(matchInfo);
    });

    function pingHost() {
      if (matched || ch !== roomChannel || !canStream(ch)) return;
      ch.send({
        type: 'broadcast',
        event: 'room_join',
        payload: { peerId, factionId: myFaction, sync: 1, ticket },
      });
    }

    ch.subscribe((status) => {
      if (ch !== roomChannel || matched) return;
      if (status === 'SUBSCRIBED') {
        ch.track({ peerId, role: 'guest', factionId: myFaction }).catch(() => {});
        if (roomRetryTimer) clearInterval(roomRetryTimer);
        roomRetryTimer = setInterval(pingHost, 500);
        pingHost();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        onError?.('Connection interrupted. Retrying…');
      }
    });

    joinTimeoutTimer = setTimeout(() => {
      if (ch !== roomChannel || matched) return;
      leave();
      if (onError) onError(`No waiting host found for ID "${clean}". Double-check the code!`);
    }, 10000);
  }

  function setMatchHandlers(cb) {
    handlers = cb || {};
    if (roomChannel && matched) startHeartbeat();
    if (rankedSearchId && !rankedHeartbeatTimer) {
      const room = activeRoomId;
      const touch = () => getSupabase()?.rankedRpc('heartbeat', { p_match: room }).catch(() => {});
      touch();
      rankedHeartbeatTimer = setInterval(touch, 12000);
    }
  }

  // Live position data is only useful fresh. While the socket is down Supabase
  // would send each message as its own HTTP request, and on a slow uplink they
  // would queue up, so in both cases skip this one and send the next.
  function canStream(ch) {
    if (ch.state !== undefined && ch.state !== 'joined') return false;
    const client = ch.socket;
    if (client && typeof client.isConnected === 'function' && !client.isConnected()) return false;
    const ws = client?.socketAdapter?.socket?.conn || client?.conn;
    return !(ws && ws.bufferedAmount > 4000);
  }

  function stateReady() {
    return !!roomChannel && activeRole === 'host' && performance.now() - lastStateSent >= 32 && canStream(roomChannel);
  }

  function broadcastMatch(ch, event, payload) {
    ch.send({ type: 'broadcast', event, payload: matchTicket ? { ...payload, roomTicket: matchTicket } : payload });
  }

  function sendState(snapshot) {
    if (!stateReady()) return false; // ~30 Hz cap
    lastStateSent = performance.now();
    broadcastMatch(roomChannel, 'mp_state', snapshot);
    return true;
  }

  // Returns false when the input was not sent.
  function sendInput(inp, force) {
    if (!roomChannel || activeRole !== 'guest') return false;
    const now = performance.now();
    if (!force && now - lastInputSent < 32) return false; // ~30 Hz cap
    if (!canStream(roomChannel)) return false;
    lastInputSent = now;
    broadcastMatch(roomChannel, 'mp_input', inp);
    return true;
  }

  function sendEvent(evt) {
    if (!roomChannel) return;
    broadcastMatch(roomChannel, 'mp_event', evt);
  }

  function sendRematch(round) {
    if (!roomChannel || (round && !canStream(roomChannel))) return;
    broadcastMatch(roomChannel, 'mp_rematch', { peerId, round });
  }

  function sendLeave() {
    const ch = roomChannel;
    if (ch) {
      try { broadcastMatch(ch, 'mp_leave', { peerId }); } catch (_) {}
      roomChannel = null;
      setTimeout(() => cleanupChannel(ch), 180);
    }
    leave();
  }

  window.ArcaneMP = {
    getPeerId: () => peerId,
    getRoomId: () => activeRoomId,
    getRole: () => activeRole,
    normalizeCode,
    startQuickMatch,
    createPrivateRoom,
    joinPrivateRoom,
    setMatchHandlers,
    stateReady,
    sendState,
    sendInput,
    sendEvent,
    sendRematch,
    settleRankedRoom,
    sendLeave,
    leave,
  };
})();
