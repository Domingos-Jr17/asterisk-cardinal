export interface Request {
  sessionId: string;
  msisdn: string;      // Changed from phoneNumber to match Go
  serviceCode: string;
  text: string;
  meta?: Record<string, string>;
}

export interface Reply {
  continue: boolean;   // Changed from isLast to match Go
  message: string;     // Changed from text to match Go
}

// Helper functions to match Go API
export function CON(msg: string): Reply { 
  return { continue: true, message: msg }; 
}
export function END(msg: string): Reply { 
  return { continue: false, message: msg }; 
}