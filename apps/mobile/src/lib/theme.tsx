import { createContext, useContext, type ReactNode } from 'react';
import { ink as inkOf, paper, type Ink } from '@memory-bank/core';

export const F = {
  regular: 'BricolageGrotesque_400Regular',
  semi: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_800ExtraBold',
  hand: 'GochiHand_400Regular',
  mono: 'SpaceMono_400Regular',
  monoBold: 'SpaceMono_700Bold',
  serif: 'DMSerifDisplay_400Regular',
};

export const C = paper;

const InkContext = createContext<Ink>(inkOf('cobalt'));

/** Everything inside takes on one bank's ink. */
export function InkProvider({ ink, children }: { ink: string | null | undefined; children: ReactNode }) {
  return <InkContext.Provider value={inkOf(ink)}>{children}</InkContext.Provider>;
}

export function useInk() {
  return useContext(InkContext);
}
