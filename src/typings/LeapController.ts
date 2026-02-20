
export enum LeapMenuMode {
	Home = 0,
	UnitSelection = 1,
	UnitControl = 2
}

export enum LeapSelectionMode {
	None = 0,
	MacroSelection = 1,
	MicroSelection = 2
}


export interface LeapPointer {
    location: LeapPointerLocation;
    selectionMode: LeapSelectionMode;
    isActive: boolean;
}

export interface LeapPointerLocation {
    x: number;
    y: number;
    z: number;
}