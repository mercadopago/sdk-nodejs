import { RestClient } from '@utils/restClient';
import { MercadoPagoConfig } from '@src/mercadoPagoConfig';

import type { OrderUpdateTransactionClient } from './types';
import { PaymentApiResponse, PaymentRequest } from '../../commonTypes';
import updateTransaction from '.';

jest.mock('@utils/restClient');

describe('Update Order transaction', () => {
	test('should update Order transaction', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockRequestBody: PaymentRequest = {
			payment_method: {
				installments: 3,
			}
		};
		const orderId = '01JE3XD9V38N19CSFH40K6G3EY';
		const transactionId = 'pay_01JE3XD9V38N19CSFH443VVHAJ';
		const mockUpdate: OrderUpdateTransactionClient = {
			id: orderId,
			transactionId,
			body: mockRequestBody,
			config
		};
		const mockResponse: PaymentApiResponse = {
			api_response: {
				status: 200,
				headers: [
					'Content-Type', ['application/json']
				]
			},
			payment_method: {
				installments: 3,
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockResponse);

		const updatedTransaction = await updateTransaction(mockUpdate);

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/transactions/${transactionId}`,
			{
				body: JSON.stringify(mockRequestBody),
				headers: {
					Authorization: 'Bearer access_token'
				},
				method: 'PUT',
				timeout: 5000
			}
		);
		expect(updatedTransaction).toEqual(mockResponse);
	});

	test('public updateTransaction serializes the financial institution in its payment method', async () => {
		const { Order } = await import('../..');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const orderId = 'ORD01J49MMW3SSBK5PSV3DFR32959';
		const transactionId = 'PAY01J49MMW3SSBK5PSV3DFR32959';
		const body: PaymentRequest = {
			payment_method: { id: 'master', financial_institution: 'bank_123' },
		};
		const response: PaymentApiResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			payment_method: { id: 'master' },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(response);

		await order.updateTransaction({ id: orderId, transactionId, body });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/transactions/${transactionId}`, {
			method: 'PUT',
			headers: { Authorization: 'Bearer access_token' },
			body: JSON.stringify({
				payment_method: { id: 'master', financial_institution: 'bank_123' },
			}),
		});
	});

	test('public updateTransaction exposes payment method financial institution and installment amount', async () => {
		const { Order } = await import('../..');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const response: PaymentApiResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			payment_method: {
				financial_institution: 'bank_123',
				installment_amount: '50.00',
			},
		};
		jest.spyOn(RestClient, 'fetch').mockResolvedValue(response);

		const result: PaymentApiResponse = await order.updateTransaction({
			id: 'ORD01J49MMW3SSBK5PSV3DFR32959',
			transactionId: 'PAY01J49MMW3SSBK5PSV3DFR32959',
			body: { payment_method: { installments: 2 } },
		});

		expect(result.payment_method?.financial_institution).toBe('bank_123');
		expect(result.payment_method?.installment_amount).toBe('50.00');
	});

	test('public updateTransaction accepts a shared payment method request with only a financial institution', async () => {
		const { Order } = await import('../..');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const body: PaymentRequest = {
			payment_method: { financial_institution: 'bank_456' },
		};
		const response: PaymentApiResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			payment_method: { financial_institution: 'bank_456', installment_amount: '25.00' },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(response);

		const result: PaymentApiResponse = await order.updateTransaction({
			id: 'order_456',
			transactionId: 'payment_456',
			body,
		});

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders/order_456/transactions/payment_456', {
			method: 'PUT',
			headers: { Authorization: 'Bearer access_token' },
			body: JSON.stringify({ payment_method: { financial_institution: 'bank_456' } }),
		});
		expect(result.payment_method?.financial_institution).toBe('bank_456');
		expect(result.payment_method?.installment_amount).toBe('25.00');
	});
});
