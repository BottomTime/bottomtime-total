import { ReadableStream, TransformStream, WritableStream } from 'stream/web';
import { TextDecoder, TextEncoder } from 'util';
import { MessageChannel, MessagePort } from 'worker_threads';

Object.assign(globalThis, {
  ReadableStream,
  MessageChannel,
  MessagePort,
  TextDecoder,
  TextEncoder,
  TransformStream,
  WritableStream,
});
