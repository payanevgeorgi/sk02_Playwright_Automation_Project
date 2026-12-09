// TESTING: Data-driven cases for registration validation (business case A2).
//
// The UI test and the API test loop over the SAME table: adding a row adds a test in both
// layers. Each row breaks exactly one rule; the other fields come from buildCustomer().
import type { RegisterInput } from '../../api/types';
import { messages } from '../messages';

export interface InvalidRegistrationCase {
	rule: string;
	input: Partial<RegisterInput>;
	error: string;
}

export const invalidRegistrations: InvalidRegistrationCase[] = [
	{ rule: 'a name with only 1 character', input: { name: 'A' }, error: messages.validation.name },
	{ rule: 'an email without a domain', input: { email: 'maria.ivanova@' }, error: messages.validation.email },
	{ rule: 'a password without a number', input: { password: 'NoNumbersHere' }, error: messages.validation.password },
	{ rule: 'a password shorter than 8 characters', input: { password: 'Abc1234' }, error: messages.validation.password },
];
