import Peer, { DataConnection } from 'peerjs';
import { NetworkMessage } from '../types/game';

export class P2PManager {
  private peer: Peer | null = null;
  private connections: Map<string, DataConnection> = new Map();
  private hostConnection: DataConnection | null = null;
  public isHost = false;
  public myPeerId = '';
  public roomCode = '';

  // HOST: Create room
  public createRoom(
    roomCode: string,
    onClientJoin: (peerId: string) => void,
    onClientMessage: (peerId: string, msg: NetworkMessage) => void,
    onClientLeave: (peerId: string) => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      this.isHost = true;
      this.roomCode = roomCode.toUpperCase();
      const peerId = `elfuego-${this.roomCode.toLowerCase()}`;

      // Create Peer with public STUN/TURN servers
      this.peer = new Peer(peerId, {
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' },
          ],
        },
      });

      this.peer.on('open', (id) => {
        this.myPeerId = id;
        resolve(this.roomCode);
      });

      this.peer.on('error', (err) => {
        console.error('PeerJS Host Error:', err);
        reject(err);
      });

      this.peer.on('connection', (conn) => {
        conn.on('open', () => {
          this.connections.set(conn.peer, conn);
          onClientJoin(conn.peer);

          conn.on('data', (data) => {
            onClientMessage(conn.peer, data as NetworkMessage);
          });

          conn.on('close', () => {
            this.connections.delete(conn.peer);
            onClientLeave(conn.peer);
          });
        });
      });
    });
  }

  // CLIENT: Join room
  public joinRoom(
    roomCode: string,
    onHostMessage: (msg: NetworkMessage) => void,
    onDisconnected: () => void
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      this.isHost = false;
      this.roomCode = roomCode.toUpperCase();
      const targetHostId = `elfuego-${this.roomCode.toLowerCase()}`;

      this.peer = new Peer({
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:global.stun.twilio.com:3478' },
          ],
        },
      });

      this.peer.on('open', (id) => {
        this.myPeerId = id;
        const conn = this.peer!.connect(targetHostId, {
          reliable: true,
        });

        conn.on('open', () => {
          this.hostConnection = conn;
          resolve(id);

          conn.on('data', (data) => {
            onHostMessage(data as NetworkMessage);
          });

          conn.on('close', () => {
            onDisconnected();
          });
        });

        conn.on('error', (err) => {
          console.error('Host connection error:', err);
          reject(err);
        });
      });

      this.peer.on('error', (err) => {
        console.error('PeerJS Client Error:', err);
        reject(err);
      });
    });
  }

  // Host broadcast to all connected phones
  public broadcast(msg: NetworkMessage) {
    if (!this.isHost) return;
    this.connections.forEach((conn) => {
      if (conn.open) {
        conn.send(msg);
      }
    });
  }

  // Send message to host (from client)
  public sendToHost(msg: NetworkMessage) {
    if (this.hostConnection && this.hostConnection.open) {
      this.hostConnection.send(msg);
    }
  }

  // Clean disconnect
  public disconnect() {
    this.connections.forEach((conn) => conn.close());
    this.connections.clear();
    if (this.hostConnection) {
      this.hostConnection.close();
      this.hostConnection = null;
    }
    if (this.peer) {
      this.peer.destroy();
      this.peer = null;
    }
  }
}

export const p2p = new P2PManager();
