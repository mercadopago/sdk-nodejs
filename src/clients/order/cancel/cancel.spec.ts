import { RestClient } from '@utils/restClient';
import { MercadoPagoConfig } from '@src/mercadoPagoConfig';
import cancel from './index';
import { OrderResponse } from '../commonTypes';

jest.mock('@utils/restClient');

describe('Cancel Order', () => {
	test('should cancel an Order', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = '01JE48XZBYRK6W22V7DFQRABEV';
		const mockOrderResponse: OrderResponse = {
			api_response: {
				status: 200,
				headers: { 'Content-Type': ['application/json'] }
			},
			id: orderId,
			type: 'online',
			processing_mode: 'manual',
			status: 'canceled',
			status_detail: 'canceled',
			total_amount: '200.00',
			transactions: {
				payments: [
					{
						status: 'canceled',
						status_detail: 'canceled_transaction'
					}
				]
			}
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await cancel({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders/01JE48XZBYRK6W22V7DFQRABEV/cancel',
			{
				method: 'POST',
				headers: {
					Authorization: 'Bearer access_token',
				}
			}
		);
		expect(result).toEqual(mockOrderResponse);
	});

	test('should expose Point configuration from a successful cancellation', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: { 'content-type': ['application/json'] } },
			id: 'ORD0000ABCD222233334444555566',
			type: 'point',
			status: 'canceled',
			config: { point: {} },
			transactions: { payments: [{ status: 'canceled', status_detail: 'canceled_by_api' }] },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await cancel({ id: 'ORD0000ABCD222233334444555566', config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders/ORD0000ABCD222233334444555566/cancel', {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.point).toEqual({});
	});

	test('should return the Point cancellation response without sending a body', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555566';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: { 'content-type': ['application/json'] } },
			id: orderId,
			type: 'point',
			status: 'canceled',
			status_detail: 'canceled',
			config: { point: {} },
			transactions: {
				payments: [{ status: 'canceled', status_detail: 'canceled_by_api' }],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await cancel({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/cancel`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.point).toEqual(mockOrderResponse.config?.point);
		expect(result.transactions?.payments?.[0].status_detail).toBe('canceled_by_api');
	});

	test('public cancel sends the Point terminal header only when opted in', async () => {
		const { Order } = await import('../index');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const orderId = 'ORD0000ABCD222233334444555566';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 202, headers: { 'content-type': ['application/json'] } },
			id: orderId,
			type: 'point',
			status: 'at_terminal',
			status_detail: 'at_terminal',
			transactions: { payments: [{ status: 'at_terminal', status_detail: 'cancellation_requested' }] },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await order.cancel({
			id: orderId,
			allowCancelableStatus: 'at_terminal',
			requestOptions: { idempotencyKey: 'cancel-point-terminal' },
		});

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/cancel`, {
			method: 'POST',
			headers: {
				Authorization: 'Bearer access_token',
				'x-allow-cancelable-status': 'at_terminal',
			},
			idempotencyKey: 'cancel-point-terminal',
		});
		expect(result.status).toBe('at_terminal');
		expect(result.transactions?.payments?.[0].status_detail).toBe('cancellation_requested');
	});

	test('public cancel omits the Point terminal header by default', async () => {
		const { Order } = await import('../index');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const orderId = 'ORD0000ABCD222233334444555566';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: { 'content-type': ['application/json'] } },
			id: orderId,
			type: 'point',
			status: 'canceled',
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await order.cancel({ id: orderId });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/cancel`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.status).toBe('canceled');
	});

	test('exposes QR configuration in the typed cancellation response', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555566';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: { 'content-type': ['application/json'] } },
			id: orderId,
			type: 'qr',
			status: 'canceled',
			status_detail: 'canceled',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'dynamic' } },
			transactions: { payments: [{ status: 'canceled', status_detail: 'canceled_by_api' }] },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await cancel({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/cancel`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.qr?.external_pos_id).toBe('EXTERNALPOS019285');
		expect(result.config?.qr?.mode).toBe('dynamic');
		expect(result.transactions?.payments?.[0].status_detail).toBe('canceled_by_api');
	});

	test('exposes QR CA cash_outs in the typed cancellation response', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD00001111222233334444555567';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: { 'content-type': ['application/json'] } },
			id: orderId,
			type: 'qr',
			status: 'canceled',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'static' } },
			transactions: {
				cash_outs: [{
					id: 'CAS01J67CQQH5904WDBVZEM4JMEP3',
					amount: '25.00',
					status: 'canceled',
					status_detail: 'canceled_by_api',
					additional_info: { source: 'qr' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await cancel({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/cancel`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.qr?.mode).toBe('static');
		expect(result.transactions?.cash_outs?.[0].amount).toBe('25.00');
		expect(result.transactions?.cash_outs?.[0].status_detail).toBe('canceled_by_api');
		expect(result.transactions?.cash_outs?.[0].additional_info).toEqual({ source: 'qr' });
	});

	test('public cancel returns typed QR CA cash-out details without a request body', async () => {
		const { Order } = await import('../index');
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const orderId = 'ORD00001111222233334444555569';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: { 'content-type': ['application/json'] } },
			id: orderId,
			type: 'qr',
			status: 'canceled',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'hybrid' } },
			transactions: {
				cash_outs: [{
					id: 'CAS01J67CQQH5904WDBVZEM4JMEP4',
					amount: '30.00',
					status: 'canceled',
					status_detail: 'canceled_by_api',
					additional_info: { source: 'qr' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await order.cancel({ id: orderId });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/cancel`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.config?.qr?.mode).toBe('hybrid');
		expect(result.config?.qr?.external_pos_id).toBe('EXTERNALPOS019285');
		expect(result.transactions?.cash_outs?.[0].amount).toBe('30.00');
		expect(result.transactions?.cash_outs?.[0].status_detail).toBe('canceled_by_api');
		expect(result.transactions?.cash_outs?.[0].additional_info).toEqual({ source: 'qr' });
	});
});
