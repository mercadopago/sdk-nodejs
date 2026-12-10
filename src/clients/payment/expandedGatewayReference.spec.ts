import type { GatewayReference, PaymentResponse } from './commonTypes';

describe('Expanded gateway reference', () => {
	test('types the flat card-network identifiers returned by the API', () => {
		const body = '{"id":20792195337,"status":"approved","point_of_interaction":null,"expanded":{"gateway":{"reference":{"network_transaction_id":"MDSNGCVWM0917","network_transaction_link_id":"Io20sTh_QtWjHMkJ047gmw"}}}}';
		const payment = JSON.parse(body) as PaymentResponse;

		const reference: GatewayReference | undefined = payment.expanded?.gateway?.reference;

		expect(reference?.network_transaction_id).toBe('MDSNGCVWM0917');
		expect(reference?.network_transaction_link_id).toBe('Io20sTh_QtWjHMkJ047gmw');
	});

	test('leaves the link id undefined when the card network does not return it', () => {
		const payment = JSON.parse('{"expanded":{"gateway":{"reference":{"network_transaction_id":"VISA123"}}}}') as PaymentResponse;

		expect(payment.expanded?.gateway?.reference?.network_transaction_id).toBe('VISA123');
		expect(payment.expanded?.gateway?.reference?.network_transaction_link_id).toBeUndefined();
	});

	test('does not expose network_data, which the API never returns in this node', () => {
		const reference: GatewayReference = { network_transaction_id: 'MDSNGCVWM0917' };

		// @ts-expect-error network_data only exists in point_of_interaction.transaction_data
		expect(reference.network_data).toBeUndefined();
	});
});
