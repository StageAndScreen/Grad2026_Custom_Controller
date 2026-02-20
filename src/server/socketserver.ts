import { Server } from "socket.io";
import { httpServer } from "./webserver";
import { eosInterface } from "./services/EosOscInterface";

export const io = new Server(httpServer);

io.on("connection", (socket) => {
	console.log(`socket connection: ${socket.id}`);

	socket.emit("setShowName", {showName: eosInterface.instanceState["show_name"]})
});
