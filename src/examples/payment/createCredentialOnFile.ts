/**
 * Mercado Pago credential-on-file (CoF) charges with the Payments API.
 *
 * Covers the three scenarios of the Automatic Payments documentation:
 * 1. CIT  - first charge of a subscription with the cardholder present (stores the card).
 * 2. MIT  - recurring charge on a fixed schedule, initiated by the merchant.
 * 3. MIT  - unscheduled charge triggered by a usage event.
 *
 * Every request asks for `expanded.gateway.reference` (sent as `X-Expand-Response-Nodes`).
 * Store the identifiers it returns and resend them in the next charge of the chain:
 * - `network_transaction_id`      -> `network_data.transaction_id`
 * - `network_transaction_link_id` -> `network_data.transaction_link_id` (Mastercard only)
 * - the reference payment `id`    -> `reference.id`
 *
 * @see {@link https://www.mercadopago.com/developers/en/docs/automatic-payments/recurring-charges Documentation }.
 */

import MercadoPago, { Payment } from '@src/index';

const client = new MercadoPago({ accessToken: '<ACCESS_TOKEN>' });
const payment = new Payment(client);

async function run(): Promise<void> {
	// 1. CIT - first charge, stores the card and starts the chain.
	const cit = await payment.create({
		body: {
			transaction_amount: 100,
			token: '<CARD_TOKEN>',
			installments: 1,
			payment_method_id: 'master',
			payer: { type: 'customer', id: '<CUSTOMER_ID>' },
			point_of_interaction: {
				type: 'CREDENTIAL_ON_FILE',
				sub_type: 'recurring',
				// Optional: only sellers that need the state for tax purposes send `location`, e.g.
				// location: { state_id: 'AR-B', source: 'collector' },
				transaction_data: {
					first_transaction: true,
					storage: 'store',
					transaction_initiator: 'customer',
					subscription_id: '<SUBSCRIPTION_ID>',
					subscription_sequence: { number: 1, total: 12 },
					invoice_period: { period: 1, type: 'monthly' },
					billing_date: '2026-01-25',
				},
			},
		},
		requestOptions: { idempotencyKey: '<IDEMPOTENCY_KEY_1>', expandResponseNodes: 'gateway.reference' },
	});

	const reference = cit.expanded?.gateway?.reference;
	const firstPaymentId = String(cit.id);
	const networkData = {
		transaction_id: reference?.network_transaction_id,
		transaction_link_id: reference?.network_transaction_link_id,
	};

	// 2. MIT - recurring charge on the agreed schedule.
	const recurring = await payment.create({
		body: {
			transaction_amount: 100,
			token: '<CARD_TOKEN>',
			installments: 1,
			payment_method_id: 'master',
			payer: { type: 'customer', id: '<CUSTOMER_ID>' },
			point_of_interaction: {
				type: 'CREDENTIAL_ON_FILE',
				sub_type: 'recurring',
				transaction_data: {
					first_transaction: false,
					storage: 'stored',
					transaction_initiator: 'merchant',
					network_data: networkData,
					subscription_id: '<SUBSCRIPTION_ID>',
					subscription_sequence: { number: 2, total: 12 },
					invoice_period: { period: 1, type: 'monthly' },
					billing_date: '2026-02-25',
					reference: { id: firstPaymentId },
				},
			},
		},
		requestOptions: { idempotencyKey: '<IDEMPOTENCY_KEY_2>', expandResponseNodes: 'gateway.reference' },
	});
	console.log('recurring MIT:', recurring.id, recurring.status);

	// 3. MIT - unscheduled charge (usage event), without subscription fields.
	const unscheduled = await payment.create({
		body: {
			transaction_amount: 15,
			token: '<CARD_TOKEN>',
			installments: 1,
			payment_method_id: 'master',
			payer: { type: 'customer', id: '<CUSTOMER_ID>' },
			point_of_interaction: {
				type: 'CREDENTIAL_ON_FILE',
				sub_type: 'unscheduled',
				transaction_data: {
					first_transaction: false,
					storage: 'stored',
					transaction_initiator: 'merchant',
					network_data: networkData,
					reference: { id: firstPaymentId },
				},
			},
		},
		requestOptions: { idempotencyKey: '<IDEMPOTENCY_KEY_3>', expandResponseNodes: 'gateway.reference' },
	});
	console.log('unscheduled MIT:', unscheduled.id, unscheduled.status);
}

run().catch(console.log);
