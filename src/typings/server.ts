import { IUser } from "./common";

export {};


declare global {
	namespace Express {
		interface User extends IUser {}
	}
}
