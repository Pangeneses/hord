import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { io, Socket } from 'socket.io-client';
import * as mediasoup from 'mediasoup-client';

import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class StreamService implements OnDestroy {
  readonly API = environment.endpoints.photography.baseV1 + '/document';

  private socket?: Socket;
  private device?: mediasoup.Device;
  private producerTransport?: mediasoup.types.Transport;
  private consumerTransport?: mediasoup.types.Transport;
  private producers = new Map<string, mediasoup.types.Producer>();
  private consumers = new Map<string, mediasoup.types.Consumer>();

  constructor(private http: HttpClient) {}

  ngOnDestroy(): void {
    this.producers.forEach((p) => p.close());
    this.producers.clear();
    this.consumers.forEach((c) => c.close());
    this.consumers.clear();
    this.closeProducerTransport();
    this.closeConsumerTransport();
    this.disconnectSocket();
  }

  /* ===================== SOCKET ===================== */

  connectSocket(): void {
    if (this.socket?.connected) return;

    this.socket = io(environment.endpoints.photography.signaling, {
      path: '/socket.io/',
      transports: ['websocket'],
      reconnection: true,
      forceNew: true,
    });

    this.socket.on('connect', () => console.log('socket connected'));
    this.socket.on('disconnect', (reason) => console.log('socket disconnected', reason));
    this.socket.on('connect_error', (err) => console.error('socket connect_error', err));
  }

  disconnectSocket(): void {
    this.socket?.disconnect();
  }

  private socketRequest<T>(event: string, data: object, timeoutMs = 10000): Promise<T> {
    return new Promise((resolve, reject) => {
      if (!this.socket) {
        reject(new Error('Socket not connected'));
        return;
      }
      this.socket.timeout(timeoutMs).emit(event, data, (err: Error | null, response: any) => {
        if (err) reject(new Error(`${event} timed out after ${timeoutMs}ms`));
        else if (response?.error) reject(new Error(response.error));
        else resolve(response as T);
      });
    });
  }

  /* ===================== DEVICE ===================== */

  private async initializeDevice(): Promise<mediasoup.Device> {
    if (this.device?.loaded) return this.device;

    const device = new mediasoup.Device();
    const routerRtpCapabilities = await this.socketRequest<mediasoup.types.RtpCapabilities>(
      'getRouterRtpCapabilities',
      {},
    );
    await device.load({ routerRtpCapabilities });

    this.device = device;
    return device;
  }

  private generateStreamId(): string {
    return `stream-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /* ===================== PRODUCE (BROADCASTER) ===================== */

  async startProducing(stream: MediaStream): Promise<string> {
    const device = await this.initializeDevice();
    const streamId = this.generateStreamId();

    const transportParams = await this.socketRequest<any>('createProducerTransport', { streamId });
    const transport = device.createSendTransport(transportParams);
    this.producerTransport = transport;

    transport.on('connect', async ({ dtlsParameters }, callback, errback) => {
      try {
        await this.socketRequest('connectProducerTransport', { streamId, dtlsParameters });
        callback();
      } catch (error) {
        errback(error as Error);
      }
    });

    transport.on('produce', async ({ kind, rtpParameters }, callback, errback) => {
      try {
        const { id } = await this.socketRequest<{ id: string }>('produce', {
          streamId,
          kind,
          rtpParameters,
        });
        callback({ id });
      } catch (error) {
        errback(error as Error);
      }
    });

    const videoTrack = stream.getVideoTracks()[0];
    const audioTrack = stream.getAudioTracks()[0];

    if (videoTrack) {
      const vp8Codec = device.recvRtpCapabilities.codecs?.find(
        (c) => c.kind === 'video' && c.mimeType.toLowerCase() === 'video/vp8',
      );
      const videoProducer = await transport.produce({ track: videoTrack, codec: vp8Codec });
      videoProducer.on('trackended', () => console.error('producer track ended'));
      videoProducer.on('transportclose', () => console.error('producer transport closed'));
      this.producers.set(`${streamId}-video`, videoProducer);
    }

    if (audioTrack) {
      const audioProducer = await transport.produce({ track: audioTrack });
      this.producers.set(`${streamId}-audio`, audioProducer);
    }

    return streamId;
  }

  stopProducing(streamId: string): void {
    for (const kind of ['video', 'audio']) {
      this.producers.get(`${streamId}-${kind}`)?.close();
      this.producers.delete(`${streamId}-${kind}`);
    }
    this.closeProducerTransport();

    this.http.post(`${this.API}/end`, { streamId }).subscribe({
      next: (res) => console.log('stream ended', res),
      error: (err) => console.error('stream end failed', err),
    });
  }

  private closeProducerTransport(): void {
    this.producerTransport?.close();
    this.producerTransport = undefined;
  }

  /* ===================== CONSUME (VIEWER) ===================== */

  async startConsuming(streamId: string): Promise<MediaStream> {
    const device = await this.initializeDevice();

    const transportParams = await this.socketRequest<any>('createConsumerTransport', { streamId });
    const transport = device.createRecvTransport(transportParams);
    this.consumerTransport = transport;

    transport.on('connect', async ({ dtlsParameters }, callback, errback) => {
      try {
        await this.socketRequest('connectConsumerTransport', { streamId, dtlsParameters });
        callback();
      } catch (error) {
        errback(error as Error);
      }
    });

    const mediaStream = new MediaStream();

    for (const kind of ['video', 'audio'] as const) {
      try {
        const params = await this.socketRequest<{
          id: string;
          producerId: string;
          kind: mediasoup.types.MediaKind;
          rtpParameters: mediasoup.types.RtpParameters;
        }>('consume', { streamId, kind, rtpCapabilities: device.recvRtpCapabilities });

        const consumer = await transport.consume(params);
        mediaStream.addTrack(consumer.track);
        this.consumers.set(`${streamId}-${kind}`, consumer);
      } catch (error) {
        console.warn('failed to consume', kind, error);
      }
    }

    return mediaStream;
  }

  stopConsuming(streamId: string): void {
    for (const kind of ['video', 'audio']) {
      this.consumers.get(`${streamId}-${kind}`)?.close();
      this.consumers.delete(`${streamId}-${kind}`);
    }
    this.closeConsumerTransport();
  }

  private closeConsumerTransport(): void {
    this.consumerTransport?.close();
    this.consumerTransport = undefined;
  }
}