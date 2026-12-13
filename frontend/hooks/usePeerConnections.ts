"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPeerConnection, debugConnection } from "@/lib/webrtc";
import type { Devices } from "@/lib/types";
import type { useSignaling } from "./useSignaling";

type Peer = {
  pc: RTCPeerConnection;
  stream: MediaStream;
  pending: RTCIceCandidateInit[];
  queue: Promise<void>;
  negotiated: boolean;
  ignoredOffer: boolean;
  restarted: boolean;
  restartTimer?: ReturnType<typeof setTimeout>;
};
function updated<T>(map: Map<number, T>, id: number, value?: T) {
  const next = new Map(map);
  if (value === undefined) next.delete(id);
  else next.set(id, value);
  return next;
}

// Reuse the negotiated transceiver when a receive-only participant enables a device.
async function syncTracks(pc: RTCPeerConnection, stream: MediaStream | null) {
  for (const kind of ["audio", "video"]) {
    const track = stream?.getTracks().find(t => t.kind === kind && t.readyState === "live");
    const transceiver = pc.getTransceivers().find(t => t.receiver.track.kind === kind);
    const direction = track ? "sendrecv" : "recvonly";
    if (!transceiver) {
      pc.addTransceiver(track ?? kind, { direction, streams: stream ? [stream] : [] });
    } else {
      if (transceiver.sender.track !== (track ?? null)) await transceiver.sender.replaceTrack(track ?? null);
      if (transceiver.direction !== direction) transceiver.direction = direction;
    }
  }
}

export function usePeerConnections(local: MediaStream | null, ownId: number,
  { send, onMessage }: ReturnType<typeof useSignaling>) {
  const [remoteStreams, setStreams] = useState(new Map<number, MediaStream>());
  const [states, setStates] = useState(new Map<number, RTCPeerConnectionState>());
  const [devices, setDevices] = useState(new Map<number, Partial<Devices>>());
  const localRef = useRef(local);
  const refresh = useRef<() => void>(() => {});
  const teardown = useRef<() => void>(() => {});
  const close = useCallback(() => teardown.current(), []);
  useEffect(() => {
    localRef.current = local;
    refresh.current();
  }, [local]);

  useEffect(() => {
    const peers = new Map<number, Peer>();
    function drop(id: number, failed = false) {
      const peer = peers.get(id);
      peers.delete(id);
      clearTimeout(peer?.restartTimer);
      peer?.pc.close();
      setStreams(s => updated(s, id));
      setStates(s => updated(s, id, failed ? "failed" : undefined));
      setDevices(s => updated(s, id));
    }
    function enqueue(id: number, peer: Peer, work: () => Promise<void>) {
      peer.queue = peer.queue.then(async () => {
        if (peers.get(id) === peer) await work();
      }).catch(() => {
        if (peers.get(id) === peer) drop(id, true);
      });
    }
    async function offer(id: number, peer: Peer) {
      const pc = peer.pc;
      if (pc.signalingState !== "stable") return;
      await pc.setLocalDescription(await pc.createOffer());
      if (peers.get(id) === peer && pc.localDescription)
        send({ type: "offer", to: id, sdp: pc.localDescription });
    }
    function get(id: number) {
      const existing = peers.get(id);
      if (existing) return existing;
      const pc = createPeerConnection();
      const peer: Peer = { pc, stream: new MediaStream(), queue: Promise.resolve(), pending: [],
        negotiated: false, ignoredOffer: false, restarted: false };
      peers.set(id, peer);
      setStates(s => updated(s, id, "connecting"));
      pc.onicecandidate = ({ candidate }) => {
        if (candidate && peers.get(id) === peer) send({ type: "ice", to: id, candidate: candidate.toJSON() });
      };
      pc.ontrack = ({ track }) => {
        if (peers.get(id) !== peer) return;
        peer.stream.addTrack(track);
        setStreams(s => updated(s, id, peer.stream));
      };
      pc.onconnectionstatechange = () => {
        if (peers.get(id) !== peer) return;
        debugConnection(id, pc.connectionState);
        setStates(s => updated(s, id, pc.connectionState));
        if (pc.connectionState === "connected") clearTimeout(peer.restartTimer);
        if (pc.connectionState === "failed") {
          if (peer.restarted) drop(id, true);
          else {
            peer.restarted = true;
            pc.restartIce();
            // The browser can stay failed without dispatching a second transition.
            peer.restartTimer = setTimeout(() => {
              if (peers.get(id) === peer && pc.connectionState !== "connected") drop(id, true);
            }, 15000);
          }
        }
      };
      pc.onnegotiationneeded = () => {
        if (peer.negotiated) enqueue(id, peer, () => offer(id, peer));
      };
      return peer;
    }
    const unsubscribe = onMessage(msg => {
      if (!msg) { for (const id of peers.keys()) drop(id); setDevices(new Map()); setStates(new Map()); return; }
      if (msg.type === "peer-left") { drop(msg.participant_id); return; }
      if (msg.type === "host-muted") {
        setDevices(s => updated(s, msg.participant_id, { ...s.get(msg.participant_id), is_muted: true }));
        return;
      }
      if (msg.type === "state") {
        setDevices(s => updated(s, msg.from, { is_muted: msg.is_muted, is_video_off: msg.is_video_off }));
        return;
      }
      if (msg.type === "peers") {
        for (const { participant_id: id } of msg.peers) {
          const peer = get(id);
          enqueue(id, peer, async () => { await syncTracks(peer.pc, localRef.current); await offer(id, peer); });
        }
        return;
      }
      if (msg.type === "peer-joined" || msg.type === "pong") return;
      const id = msg.from, peer = get(id), pc = peer.pc;
      enqueue(id, peer, async () => {
        if (msg.type === "ice") {
          if (peer.ignoredOffer) return;
          if (!pc.remoteDescription) peer.pending.push(msg.candidate);
          else await pc.addIceCandidate(msg.candidate);
          return;
        }
        // Simultaneous later device changes / ICE restarts use a stable polite peer.
        peer.ignoredOffer = msg.type === "offer" && pc.signalingState !== "stable" && ownId < id;
        if (peer.ignoredOffer) return;
        await pc.setRemoteDescription(msg.sdp);
        for (const candidate of peer.pending.splice(0)) await pc.addIceCandidate(candidate);
        if (msg.type === "offer") {
          await syncTracks(pc, localRef.current);
          await pc.setLocalDescription(await pc.createAnswer());
          if (peers.get(id) === peer && pc.localDescription)
            send({ type: "answer", to: id, sdp: pc.localDescription });
        }
        peer.negotiated = true;
      });
    });
    refresh.current = () => {
      for (const [id, peer] of peers) enqueue(id, peer, () => syncTracks(peer.pc, localRef.current));
    };
    teardown.current = () => {
      unsubscribe();
      refresh.current = () => {};
      for (const id of peers.keys()) drop(id);
    };
    return teardown.current;
  }, [onMessage, ownId, send]);
  return { remoteStreams, states, devices, close };
}
