/** Audiodatei als Mono-Samples in der gewünschten Abtastrate (der Browser rechnet um) */
export async function decodeAudioMono(file: Blob, sampleRate: number): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, 1, sampleRate)
  const buf = await ctx.decodeAudioData(await file.arrayBuffer())
  const out = new Float32Array(buf.length)
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c)
    for (let i = 0; i < ch.length; i++) out[i] += ch[i] / buf.numberOfChannels
  }
  return out
}
