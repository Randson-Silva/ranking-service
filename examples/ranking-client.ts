export interface AddPointsPayload {
  userId: string;
  userName: string;
  referenceId: string;
  points?: number;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export class RankingClient {
  constructor(private readonly baseUrl = 'http://localhost:3334') {}

  async addPoints(payload: AddPointsPayload) {
    const response = await fetch(`${this.baseUrl}/api/v1/points`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${JSON.stringify(data)}`);
    }
    return { status: response.status, data };
  }

  async getRanking(limit = 10, offset = 0) {
    const response = await fetch(
      `${this.baseUrl}/api/v1/ranking?limit=${limit}&offset=${offset}`
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${JSON.stringify(data)}`);
    }
    return data;
  }

  async getUserRanking(userId: string) {
    const response = await fetch(`${this.baseUrl}/api/v1/ranking/${userId}`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${JSON.stringify(data)}`);
    }
    return data;
  }

  async health() {
    const response = await fetch(`${this.baseUrl}/api/v1/health`);
    return response.json();
  }
}
