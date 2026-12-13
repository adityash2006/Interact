import type { Devices } from "./types";

type Directed =
  | { type: "offer" | "answer"; to: number; sdp: RTCSessionDescriptionInit }
  | { type: "ice"; to: number; candidate: RTCIceCandidateInit };

export type Outgoing = Directed | ({ type: "state" } & Devices) | { type: "ping" };
type Peer = { participant_id: number; display_name: string };
export type Incoming =
  | (Directed & { from: number })
  | ({ type: "state"; from: number } & Devices)
  | { type: "peers"; peers: Peer[] }
  | ({ type: "peer-joined" } & Peer)
  | { type: "peer-left"; participant_id: number }
  | { type: "host-muted"; participant_id: number }
  | { type: "pong" };

export function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [{ urls: process.env.NEXT_PUBLIC_STUN_URL || "stun:stun.l.google.com:19302" }];
  const turn = process.env.NEXT_PUBLIC_TURN_URL;
  if (turn) servers.push({ urls: turn, username: process.env.NEXT_PUBLIC_TURN_USERNAME,
    credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL });
  return servers;
}

export function createPeerConnection() {
  return new RTCPeerConnection({ iceServers: buildIceServers() });
}

export function signalingUrl(code: string, id: number) {
  const base = process.env.NEXT_PUBLIC_WS_URL ||
    (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/^http/, "ws");
  return base.replace(/\/$/, "") + "/ws/meetings/" + encodeURIComponent(code) + "?participant_id=" + id;
}

export function debugConnection(id: number, state: RTCPeerConnectionState) {
  if (process.env.NEXT_PUBLIC_WEBRTC_DEBUG === "1") console.debug("WebRTC peer", id, state);
}
