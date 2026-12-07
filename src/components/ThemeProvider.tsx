import React, { createContext, useContext } from "react";
import { getTheme, THEMES, type ThemeId, type ThemeTokens } from "../lib/themes";

const ThemeContext = createContext<ThemeTokens>(THEMES.swiss_noir);

export interface ThemeProviderProps {
  /** Active visual theme id (defaults to "swiss_noir" for 100% legacy parity) */
  themeId?: ThemeId;
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({
  themeId = "swiss_noir",
  children,
}) => {
  const tokens = React.useMemo(() => getTheme(themeId), [themeId]);
  return (
    <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>
  );
};

/**
 * Reads active ThemeTokens from the nearest ThemeProvider.
 * Safely falls back to THEMES.swiss_noir when used outside ThemeProvider.
 */
export const useTheme = (): ThemeTokens => {
  return useContext(ThemeContext);
};
