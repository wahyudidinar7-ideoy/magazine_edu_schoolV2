import { handleAiWrite, type ApiRequest, type ApiResponse } from "../_lib/handlers";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  return handleAiWrite(req, res);
}
