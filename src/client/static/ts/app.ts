import $ from "jquery";
import axios from "axios";
import { io } from "socket.io-client";
import { EncoderCategories, SetEncoderCategorySocketPacket, Wheel } from "../../../common/EOS";

const socket = io();
socket.on("connect", () => console.log(`Connect: ${socket.id}`));
socket.on("disconnect", () => console.log("Disconnect"));

socket.on("setShowName", ({ showName }) => {
	console.log(showName);
	$("[data-show-name]").text(showName);
});

socket.on("setEncoderCategory", ({ category, page, pageCount, wheelsConfig }: SetEncoderCategorySocketPacket) => {
	$("#wheels-category").text(EncoderCategories[category]);
	$("#wheels-page").text(page + 1);
	$("#wheels-page-total").text(pageCount);

	// Reset wheel names and values
	$(`[id ^="wheel-"][id $="-name"]`).text("");
	$(`[id ^="wheel-"][id $="-value"]`).text("");

	for (let i = 0; i < wheelsConfig?.length; i++) {
		const { name, value } = wheelsConfig[i];
		$(`#wheel-${i + 1}-name`).text(name);
		$(`#wheel-${i + 1}-value`).text(value);
	}
});

setInterval(() => {
	const d = new Date();
	const hours = d.getHours();
	const minutes = d.getMinutes();
	$("[data-clock]").text(`${hours}:${minutes}`);
}, 5 * 1000);

export const startRecording = () => axios({ method: "GET", url: "/startRecording" });
export const stopRecording = () => axios({ method: "GET", url: "/stopRecording" });
