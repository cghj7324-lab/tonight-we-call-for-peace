export interface ConflictLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: 'active' | 'peaceful';
  severity: number; // 1-10
  description: string;
  peaceMessageCount: number;
  messages: PeaceMessage[];
}

export interface PeaceMessage {
  id: string;
  author: string;
  text: string;
  audioData?: string; // Base64 or Blob url
  timestamp: string;
}

export interface GeolocationCorrectionResponse {
  success: boolean;
  correctedName: string;
  lat: number;
  lng: number;
  description: string;
  confidence: number;
  matchedPredefinedId?: string;
  message?: string;
}
