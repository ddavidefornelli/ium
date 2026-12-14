export interface HelloResponse {
  message: string;
  time: string;
}

export async function getHello(): Promise<HelloResponse> {
  const res = await fetch('/api/hello');
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as HelloResponse;
}
