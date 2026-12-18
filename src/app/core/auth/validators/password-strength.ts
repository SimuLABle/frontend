import { ZxcvbnFactory } from '@zxcvbn-ts/core';
import {
  adjacencyGraphs,
  dictionary,
} from '@zxcvbn-ts/language-common';

const zxcvbn = new ZxcvbnFactory({
  graphs: adjacencyGraphs,
  dictionary,
});

export function getPasswordStrength(
  password: string,
  userInputs: string[] = [],
): number {
  return zxcvbn.check(password, [
    'simulable',
    ...userInputs,
  ]).score;
}