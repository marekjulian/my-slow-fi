import type { ParserId } from '@my-slow-fi/shared';
import { GenericBrokerageParser } from './brokerage.parser.js';
import type { CsvParser } from './csv-parser.interface.js';
import { GenericCreditCardParser } from './credit-card.parser.js';

export const CSV_PARSERS = Symbol('CSV_PARSERS');
export type ParserRegistry = ReadonlyMap<ParserId, CsvParser>;

export const createParserRegistry = (): ParserRegistry =>
  new Map<ParserId, CsvParser>(
    [new GenericCreditCardParser(), new GenericBrokerageParser()].map((p) => [p.id, p]),
  );
