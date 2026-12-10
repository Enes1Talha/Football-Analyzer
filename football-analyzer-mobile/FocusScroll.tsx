import { createContext, type ComponentRef } from 'react';
import type { TextInput } from 'react-native';

// The outer scroll view owns keyboard avoidance; inputs request visibility.
export type FocusedInput = ComponentRef<typeof TextInput>;
export const FocusScroll = createContext<(input: FocusedInput | null) => void>(() => {});
