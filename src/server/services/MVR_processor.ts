import fs from "fs"
import { XMLParser } from "fast-xml-parser";

// ## Generate Fixture Magic Sheet

const file = fs.readFileSync(
	"TKTD_LX_Capture_Unzipped\\GeneralSceneDescription.xml"
);
const fileContent = file.toString();
const parser = new XMLParser();
const result = parser.parse(fileContent);

const rawFixtures = result.GeneralSceneDescription.Scene.Layers.Layer.find(
	(obj: any) => obj.ChildList?.Fixture?.length
).ChildList.Fixture.sort((f1: any, f2: any) => f1.FixtureID > f2.FixtureID);

// console.log(rawFixtures[0]);

export const fixtures = rawFixtures.map((f: any) => {
	const matrixArr = f.Matrix.slice(1, f.Matrix.length - 1)
		.split("}{")
		.map((coords: string) => coords.split(",").map((coord: any) => parseFloat(coord)));
	const matrix = {
		a: matrixArr[0],
		b: matrixArr[1],
		c: matrixArr[2],
		position: { x: matrixArr[3][0], y: matrixArr[3][1], z: matrixArr[3][2] }
	};
	f.Matrix = matrix;
	return f;
});

// console.log(fixtures.map((f: any) => f.Matrix.position));

