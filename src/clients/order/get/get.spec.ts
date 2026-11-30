import { RestClient } from '@utils/restClient';
import { MercadoPagoConfig } from '@src/mercadoPagoConfig';
import get from './index';
import { OrderResponse } from '../commonTypes';

jest.mock('@utils/restClient');

describe('Get Order', () => {
	test('should get Order', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = '01JDMS5325ZDWMESRB5G2541BD';
		const mockOrderResponse: OrderResponse = {
			api_response: {
				status: 200,
				headers: [
					'Content-Type', ['application/json']
				]
			},
			id: orderId,
			status: '200',
			total_amount: '200.00',
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);
		
		const result = await get({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders/01JDMS5325ZDWMESRB5G2541BD',
			{
				method: 'GET',
				headers: {
					Authorization: 'Bearer access_token',
				}
			}
		);
		expect(result).toEqual(mockOrderResponse);
	});

	test('should return Checkout PRO response fields', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9';
		const mockOrderResponse: OrderResponse = {
			api_response: {
				status: 200,
				headers: [
					'Content-Type', ['application/json']
				]
			},
			id: orderId,
			type: 'online',
			processing_mode: 'manual',
			status: 'created',
			checkout_url: 'https://www.mercadopago.com/checkout/v1/redirect?order_id=ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9',
			client_token: 'eyJhbGciOiJSUzI1NiIs...',
			config: {
				online: {
					auto_return: 'approved',
					retries: {
						allowed: false,
					},
				},
				payment_method: {
					max_installments: 12,
					installments: {
						interest_free: {
							type: 'range',
							values: [2, 6],
						},
					},
				},
			},
		};
		jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: orderId, config });

		expect(result.checkout_url).toBe(mockOrderResponse.checkout_url);
		expect(result.client_token).toBe(mockOrderResponse.client_token);
		expect(result.config.online.retries.allowed).toBe(false);
		expect(result.config.payment_method.installments.interest_free.type).toBe('range');
		expect(result.config.payment_method.installments.interest_free.values).toEqual([2, 6]);
	});

	test('should expose automatic payment subscription response fields', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			transactions: {
				payments: [{
					automatic_payments: {
						subscription: {
							id: 'subscription-1',
							sequence: { number: 1, total: 12 },
							invoice: { id: 'invoice-1', billing_date: '2026-08-26', period: { interval: 1, type: 'month' } },
						},
					},
				}],
			},
		};
		jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: 'order-1', config });
		const subscription = result.transactions?.payments?.[0].automatic_payments?.subscription;

		expect(subscription?.id).toBe('subscription-1');
		expect(subscription?.sequence?.total).toBe(12);
		expect(subscription?.invoice?.period?.type).toBe('month');
	});

	test('should expose Checkout Pro payment and Point card response fields', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			transactions: {
				payments: [{
					confirmed_amount: '120.00',
					authorization_code: '123456',
					installment_amount: '40.00',
					tip_amount: '10.00',
					card: { first_digits: '411111', last_digits: '1111' },
				}],
			},
		};
		jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: 'order-1', config });
		const payment = result.transactions?.payments?.[0];

		expect(payment?.confirmed_amount).toBe('120.00');
		expect(payment?.authorization_code).toBe('123456');
		expect(payment?.installment_amount).toBe('40.00');
		expect(payment?.tip_amount).toBe('10.00');
		expect(payment?.card?.first_digits).toBe('411111');
		expect(payment?.card?.last_digits).toBe('1111');
	});

	test('should expose Point GET payment and configuration fields without a request body', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555566';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			id: orderId,
			type: 'point',
			config: { point: {} },
			transactions: {
				payments: [{
					id: 'PAY01J67CQQH5904WDBVZEM4JMEP3',
					amount: '100.00',
					paid_amount: '110.00',
					tip_amount: '10.00',
					card: { first_digits: '411111', last_digits: '1111' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}`, {
			method: 'GET',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.point).toEqual({});
		expect(result.transactions?.payments?.[0].tip_amount).toBe('10.00');
		expect(result.transactions?.payments?.[0].card?.first_digits).toBe('411111');
		expect(result.transactions?.payments?.[0].card?.last_digits).toBe('1111');
	});

	test('should expose QR GET configuration and payment response fields', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555566';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			id: orderId,
			type: 'qr',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'dynamic' } },
			transactions: { payments: [{ amount: '100.00', status: 'approved', status_detail: 'accredited' }] },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}`, {
			method: 'GET',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.qr?.external_pos_id).toBe('EXTERNALPOS019285');
		expect(result.config?.qr?.mode).toBe('dynamic');
		expect(result.transactions?.payments?.[0].status_detail).toBe('accredited');
	});

	test('should expose QR cash-out GET response details', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555567';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			id: orderId,
			type: 'qr',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'static' } },
			transactions: {
				cash_outs: [{
					id: 'cash-out-1',
					amount: '50.00',
					status: 'pending',
					status_detail: 'ready_to_process',
					additional_info: { source: 'qr' },
				}],
			},
		};
		jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: orderId, config });

		expect(result.config?.qr?.mode).toBe('static');
		expect(result.transactions?.cash_outs?.[0].status_detail).toBe('ready_to_process');
		expect(result.transactions?.cash_outs?.[0].additional_info).toEqual({ source: 'qr' });
	});

	test('should expose QR CA GET payment and cash-out details through the typed order response', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555568';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			id: orderId,
			type: 'qr',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'dynamic' } },
			transactions: {
				payments: [{ id: 'payment-1', status: 'approved', status_detail: 'accredited' }],
				cash_outs: [{
					id: 'cash-out-1',
					amount: '25.00',
					status: 'pending',
					status_detail: 'ready_to_process',
					additional_info: { source: 'qr' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await get({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}`, {
			method: 'GET',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.qr?.external_pos_id).toBe('EXTERNALPOS019285');
		expect(result.config?.qr?.mode).toBe('dynamic');
		expect(result.transactions?.payments?.[0].status_detail).toBe('accredited');
		expect(result.transactions?.cash_outs?.[0].amount).toBe('25.00');
		expect(result.transactions?.cash_outs?.[0].status_detail).toBe('ready_to_process');
		expect(result.transactions?.cash_outs?.[0].additional_info).toEqual({ source: 'qr' });
	});
});
