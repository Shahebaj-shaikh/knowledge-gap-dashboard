import { io } from "socket.io-client";
import { api } from "./api.js";

export const socket = io(api.API_URL, {
  autoConnect: true,
  reconnection: true,
});
