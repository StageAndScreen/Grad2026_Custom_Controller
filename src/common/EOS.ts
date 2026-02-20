export const EncoderCategories: Record<number, string> = {
	1: "Intensity",
	2: "Focus",
	3: "Color",
	4: "Image",
	5: "Form",
	6: "Shutter"
};

export interface Wheel {
	name: string;
	oscName: string;
	value: number;
}

export interface SetEncoderCategorySocketPacket {
	category: number;
	page: number;
	pageCount: number;
	wheelsConfig: Wheel[];
}
