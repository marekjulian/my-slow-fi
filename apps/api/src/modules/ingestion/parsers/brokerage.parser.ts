import type { Result } from '@my-slow-fi/shared';
import { notImplemented } from '../../../common/not-implemented.js';
import type { CsvParser, ParsedFile, ParseError } from './csv-parser.interface.js';

/**
 * Placeholder until there is a real brokerage export to model. Brokerage CSVs
 * usually carry trades and positions, not just cash movements, so the
 * mapping needs a decision in docs/features/csv-import.md first.
 */
export class GenericBrokerageParser implements CsvParser {
  readonly id = 'generic-brokerage' as const;
  readonly description = 'Brokerage CSV (not implemented yet)';

  parse(_text: string): Result<ParsedFile, ParseError> {
    return notImplemented('The brokerage CSV parser');
  }
}
