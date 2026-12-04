import { MercadoPagoConfig } from '@src/mercadoPagoConfig';
import { Order } from '..';
import type { OrderEventsData, OrderEventsRequest, OrderEventsResponse } from './types';

describe('Order.events through the public client', () => {
	test('posts a typed final status and returns real 204 transport metadata', async () => {
		const config = new MercadoPagoConfig({
			accessToken: 'test-access-token',
			options: { idempotencyKey: 'default-event-key', timeout: 5000 },
		});
		const order = new Order(config);
		const body: OrderEventsRequest = {
			status: 'processed',
			status_detail: 'accredited',
			payment_method_id: 'visa',
			payment_method_type: 'credit_card',
			installments: 2,
		};
		const input: OrderEventsData = {
			id: '01HZX9T6V4W4V2ZKX1N7R3B6QF',
			body,
			requestOptions: { idempotencyKey: 'per-call-event-key', timeout: 2500 },
		};
		const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

		try {
			const result: OrderEventsResponse = await order.events(input);

			expect(fetchMock).toHaveBeenCalledTimes(1);
			const [url, init] = fetchMock.mock.calls[0];
			expect(String(url)).toBe(`https://api.mercadopago.com/v1/orders/${input.id}/events`);
			expect(init?.method).toBe('POST');
			expect(init?.body).toBe(JSON.stringify(body));
			const headers = new Headers(init?.headers);
			expect(headers.get('authorization')).toBe('Bearer test-access-token');
			expect(headers.get('content-type')).toBe('application/json');
			expect(headers.get('x-idempotency-key')).toBe('per-call-event-key');
			expect(config.options).toEqual({ idempotencyKey: 'per-call-event-key', timeout: 2500 });
			expect(result).toEqual({ api_response: { status: 204, headers: {} } });
			expect(result.api_response.status).toBe(204);
			expect(result.api_response.headers).toEqual({});

			fetchMock.mockClear();
			for (const installments of [0, -1, 1.5]) {
				const invalidBody: OrderEventsRequest = {
					status: 'processed',
					payment_method_type: 'credit_card',
					installments,
				};
				expect(() => order.events({ id: input.id, body: invalidBody })).toThrow(TypeError);
			}

			const nonCardBody: OrderEventsRequest = {
				status: 'processed',
				payment_method_type: 'credit_card',
				installments: 1,
			};
			Object.assign(nonCardBody, { payment_method_type: 'debit_card' });
			expect(() => order.events({ id: input.id, body: nonCardBody })).toThrow(TypeError);
			expect(fetchMock).not.toHaveBeenCalled();
		} finally {
			fetchMock.mockRestore();
		}
	});

	test('preserves default options when no per-call override is supplied', async () => {
		const config = new MercadoPagoConfig({
			accessToken: 'test-access-token',
			options: { idempotencyKey: 'default-event-key', timeout: 5000 },
		});
		const order = new Order(config);
		const body: OrderEventsRequest = { status: 'canceled' };
		const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, {
			status: 204,
			headers: { 'x-request-id': 'event-request-1' },
		}));

		try {
			const result: OrderEventsResponse = await order.events({
				id: '01HZX9T6V4W4V2ZKX1N7R3B6QF',
				body,
			});
			expect(fetchMock).toHaveBeenCalledTimes(1);
			const [url, init] = fetchMock.mock.calls[0];
			expect(String(url)).toBe('https://api.mercadopago.com/v1/orders/01HZX9T6V4W4V2ZKX1N7R3B6QF/events');
			expect(init?.method).toBe('POST');
			expect(init?.body).toBe(JSON.stringify(body));
			const headers = new Headers(init?.headers);
			expect(headers.get('authorization')).toBe('Bearer test-access-token');
			expect(headers.get('x-idempotency-key')).toBe('default-event-key');
			expect(config.options).toEqual({ idempotencyKey: 'default-event-key', timeout: 5000 });
			expect(result.api_response.status).toBe(204);
			expect(result.api_response.headers).toEqual({ 'x-request-id': ['event-request-1'] });
		} finally {
			fetchMock.mockRestore();
		}
	});

	test('posts a typed failed debit-card simulation through the public 204 response path', async () => {
		const order = new Order(new MercadoPagoConfig({ accessToken: 'test-access-token' }));
		const body: OrderEventsRequest = {
			status: 'failed',
			status_detail: 'high_risk',
			payment_method_id: 'master',
			payment_method_type: 'debit_card',
		};
		const input: OrderEventsData = { id: '01HZX9T6V4W4V2ZKX1N7R3B6QF', body };
		const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }));

		try {
			const result: OrderEventsResponse = await order.events(input);
			expect(fetchMock).toHaveBeenCalledTimes(1);
			const [url, init] = fetchMock.mock.calls[0];
			expect(String(url)).toBe(`https://api.mercadopago.com/v1/orders/${input.id}/events`);
			expect(init?.method).toBe('POST');
			expect(init?.body).toBe(JSON.stringify(body));
			expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-access-token');
			expect(result.api_response).toEqual({ status: 204, headers: {} });
		} finally {
			fetchMock.mockRestore();
		}
	});
});
