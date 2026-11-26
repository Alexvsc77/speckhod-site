"use client";

import { createContext, useContext } from "react";

export const MapPreferences = createContext({ suggest: false, route: false });

export function useMapPreferences() {
  return useContext(MapPreferences);
}
