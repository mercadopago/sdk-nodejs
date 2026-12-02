import { encodePathParam } from '@utils/path';
import { RestClient } from '@src/utils/restClient';
import type { OrderEventsClient, OrderEventsResponse } from './types';

/** Simulate a final status for a Point order created with test credentials. */
export default function events({ id, body, config }: OrderEventsClient): Promise<OrderEventsResponse> {
	// Inspect fields that typed callers cannot supply for other statuses,
	// while still rejecting invalid input received from JavaScript.
	const optionalFields: { status_detail?: string; payment_method_id?: string } = body;

	if (!['processed', 'failed', 'canceled', 'expired', 'refunded', 'action_required'].includes(body.status)) {
		throw new TypeError('Invalid order event status');
	}

	if (body.payment_method_id !== undefined && ![
		'amex', 'master', 'visa', 'debmaster', 'debvisa',
		'argencard', 'cabal', 'cencosud', 'cmr', 'diners',
		'naranja', 'debcabal', 'elo', 'hipercard', 'voucher_card',
	].includes(body.payment_method_id)) {
		throw new TypeError('Invalid order event payment_method_id');
	}

	if (body.status === 'processed') {
		if (body.status_detail !== undefined && body.status_detail !== 'accredited') {
			throw new TypeError('Processed order events only accept accredited status_detail');
		}
	} else if (body.status === 'failed') {
		if (body.status_detail !== undefined && ![
			'bad_filled_card_data', 'required_call_for_authorize', 'card_disabled',
			'high_risk', 'insufficient_amount', 'invalid_installments',
			'max_attempts_exceeded', 'rejected_other_reason', 'processing_error',
		].includes(body.status_detail)) {
			throw new TypeError('Invalid failed order event status_detail');
		}
	} else if (optionalFields.status_detail !== undefined || optionalFields.payment_method_id !== undefined) {
		throw new TypeError('Status detail and payment method ID require processed or failed status');
	}

	if (body.installments !== undefined &&
		(body.payment_method_type !== 'credit_card' || !Number.isInteger(body.installments) || body.installments < 1)) {
		throw new TypeError('Installments require a credit card and a positive integer');
	}

	// A successful simulation has no body; RestClient returns its HTTP metadata.
	return RestClient.fetch<OrderEventsResponse>(
		`/v1/orders/${encodePathParam(id)}/events`,
		{
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${config.accessToken}`,
			},
			body: JSON.stringify(body),
			...config.options,
		}
	);
}
