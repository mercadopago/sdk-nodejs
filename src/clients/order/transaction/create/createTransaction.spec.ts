import { RestClient } from '@utils/restClient';
import { MercadoPagoConfig } from '@src/mercadoPagoConfig';

import type { OrderCreateTransactionClient, OrderCreateTransactionRequest } from './types';
import createTransaction from '.';
import { TransactionsApiResponse } from '../../commonTypes';

jest.mock('@utils/restClient');

describe('Create Order transaction', () => {
	test('should create Order transaction', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockRequestBody: OrderCreateTransactionRequest = {
			payments: [
				{
					amount: '100.00',
					payment_method: {
						id: 'master',
						type: 'credit_card',
						token: 'card_token',
						installments: 1,
					},
				}
			]
		};
		const orderId = '01JE3XD9V38N19CSFH40K6G3EY';
		const mockCreate: OrderCreateTransactionClient = {
			id: orderId,
			body: mockRequestBody,
			config
		};
		const mockResponse: TransactionsApiResponse = {
			api_response: {
				status: 201,
				headers: [
					'Content-Type', ['application/json']
				]
			},
			payments: [
				{
					id: 'pay_01JE3XD9V38N19CSFH443VVHAJ',
					amount: '100.00',
					payment_method: {
						id: 'master',
						type: 'credit_card',
						installments: 1,
					}
				}
			]
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockResponse);

		const createdTransaction = await createTransaction(mockCreate);

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/transactions`,
			{
				body: JSON.stringify(mockRequestBody),
				headers: {
					Authorization: 'Bearer access_token'
				},
				method: 'POST',
				timeout: 5000
			}
		);
		expect(createdTransaction).toEqual(mockResponse);
	});

	test('public createTransaction serializes the financial institution in its payment method', async () => {
		const { Order } = await import('../..');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const orderId = 'ORD01J49MMW3SSBK5PSV3DFR32959';
		const body: OrderCreateTransactionRequest = {
			payments: [{
				amount: '100.00',
				payment_method: { id: 'master', financial_institution: 'bank_123' },
			}],
		};
		const response: TransactionsApiResponse = {
			api_response: { status: 201, headers: ['content-type', ['application/json']] },
			payments: [{ amount: '100.00' }],
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(response);

		await order.createTransaction({ id: orderId, body });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/transactions`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
			body: JSON.stringify({
				payments: [{
					amount: '100.00',
					payment_method: { id: 'master', financial_institution: 'bank_123' },
				}],
			}),
		});
	});

	test('public createTransaction exposes payment method financial institution and installment amount', async () => {
		const { Order } = await import('../..');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const response: TransactionsApiResponse = {
			api_response: { status: 201, headers: ['content-type', ['application/json']] },
			payments: [{
				id: 'PAY01J49MMW3SSBK5PSV3DFR32959',
				payment_method: {
					financial_institution: 'bank_123',
					installment_amount: '50.00',
				},
			}],
		};
		jest.spyOn(RestClient, 'fetch').mockResolvedValue(response);

		const result: TransactionsApiResponse = await order.createTransaction({
			id: 'ORD01J49MMW3SSBK5PSV3DFR32959',
			body: { payments: [{ amount: '100.00' }] },
		});

		expect(result.payments?.[0].payment_method?.financial_institution).toBe('bank_123');
		expect(result.payments?.[0].payment_method?.installment_amount).toBe('50.00');
	});

	test('public createTransaction accepts a shared payment method request with only a financial institution', async () => {
		const { Order } = await import('../..');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const body: OrderCreateTransactionRequest = {
			payments: [{ payment_method: { financial_institution: 'bank_456' } }],
		};
		const response: TransactionsApiResponse = {
			api_response: { status: 201, headers: ['content-type', ['application/json']] },
			payments: [{ payment_method: { financial_institution: 'bank_456', installment_amount: '25.00' } }],
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(response);

		const result: TransactionsApiResponse = await order.createTransaction({ id: 'order_456', body });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders/order_456/transactions', {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
			body: JSON.stringify({ payments: [{ payment_method: { financial_institution: 'bank_456' } }] }),
		});
		expect(result.payments?.[0].payment_method?.financial_institution).toBe('bank_456');
		expect(result.payments?.[0].payment_method?.installment_amount).toBe('25.00');
	});
});
