import { RestClient } from '@utils/restClient';
import { MercadoPagoConfig } from '@src/mercadoPagoConfig';
import process from './index';
import { OrderResponse } from '../commonTypes';

jest.mock('@utils/restClient');

describe('Process Order', () => {
	test('should process Order', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = '01JDWFFTAJ5S3G6JDNQ4T66FBN';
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
			status: 'processed',
			status_detail: 'accredited',
			total_amount: '200.00',
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);
		
		const result = await process({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders/01JDWFFTAJ5S3G6JDNQ4T66FBN/process',
			{
				method: 'POST',
				headers: {
					Authorization: 'Bearer access_token',
				}
			}
		);
		expect(result).toEqual(mockOrderResponse);
	});

	test('should expose Checkout API processed payment taxes without sending a body', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const orderId = 'ORD01J49MMW3SSBK5PSV3DFR32959';
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 200, headers: ['content-type', ['application/json']] },
			id: orderId,
			status: 'processed',
			transactions: {
				payments: [{
					id: 'PAY01J67CQQH5904WDBVZEM4JMEP3',
					amount: '200.00',
					paid_amount: '200.00',
					taxes_amount: '20.00',
					payment_method: { installment_amount: '100.00' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await process({ id: orderId, config });

		expect(spyFetch).toHaveBeenCalledWith(`/v1/orders/${orderId}/process`, {
			method: 'POST',
			headers: { Authorization: 'Bearer access_token' },
		});
		expect(result.transactions?.payments?.[0].taxes_amount).toBe('20.00');
		expect(result.transactions?.payments?.[0].payment_method?.installment_amount).toBe('100.00');
	});
});