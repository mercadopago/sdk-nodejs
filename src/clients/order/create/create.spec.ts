import { RestClient } from '@utils/restClient';
import { MercadoPagoConfig } from '@src/mercadoPagoConfig';

import type { OrderCreateClient, CreateOrderRequest } from './types';
import create from '.';
import { createEmailTestUser } from '@src/mocks/createEmailTestUser';
import { Order } from '..';
import type { OrderResponse } from '../commonTypes';

jest.mock('@utils/restClient');

describe('Create Order', () => {
	test('should create Order', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			total_amount: '1000.00',
			external_reference: 'ext_ref_1234',
			transactions: {
				payments: [
					{
						amount: '1000.00',
						payment_method: {
							id: 'master',
							type: 'credit_card',
							token: 'card_token',
							installments: 1,
						},
					},
				],
			},
			payer: {
				email: createEmailTestUser(),
			},
		};
		const mockCreate: OrderCreateClient = {
			body: mockBody,
			config
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch');

		await create(mockCreate);

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			{
				body: JSON.stringify(mockBody),
				headers: {
					Authorization: 'Bearer access_token'
				},
				method: 'POST',
				timeout: 5000
			}
		);
	});

	test('should accept newly added typed request fields', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			total_amount: '1000.00',
			currency: 'BRL',
			external_reference: 'ext_ref_1234',
			transactions: {
				payments: [
					{
						amount: '1000.00',
						payment_method: {
							id: 'master',
							type: 'credit_card',
							token: 'card_token',
							installments: 1,
						},
						stored_credential: {
							payment_initiator: 'customer',
							reason: 'recurring',
							store_payment_method: true,
							first_payment: false,
							previous_transaction_reference: 'prev_ref_123',
						},
					},
				],
			},
			payer: {
				email: createEmailTestUser(),
			},
			shipment: {
				mode: 'me2',
				local_pickup: false,
				cost: '10.00',
				free_shipping: true,
				free_methods: [{ id: 1 }, { id: 2 }],
				address: {
					street_name: 'Av. Sample',
					street_number: '123',
					zip_code: '01310000',
					floor: '2',
					apartment: 'B',
					neighborhood: 'Centro',
					state: 'SP',
					city: 'Sao Paulo',
					complement: 'near park',
				},
			},
			integration_data: {
				integrator_id: 'integrator_1',
				platform_id: 'platform_1',
				corporation_id: 'corp_1',
				sponsor: {
					id: 'sponsor_1',
				},
			},
			config: {
				online: {
					callback_url: 'https://example.com/callback',
					transaction_security: {
						validation: 'on_fraud_risk',
						liability_shift: 'required',
					},
				},
			},
		};
		const mockCreate: OrderCreateClient = {
			body: mockBody,
			config
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch');

		await create(mockCreate);

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			{
				body: JSON.stringify(mockBody),
				headers: {
					Authorization: 'Bearer access_token'
				},
				method: 'POST',
				timeout: 5000
			}
		);
	});

	test('should serialize automatic payment subscription fields', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			total_amount: '1000.00',
			transactions: {
				payments: [{
					amount: '1000.00',
					automatic_payments: {
						subscription: {
							id: 'subscription-1',
							sequence: { number: 1, total: 12 },
							invoice: {
								id: 'invoice-1',
								billing_date: '2026-08-26',
								period: { interval: 1, type: 'month' },
							},
						},
					},
				}],
			},
		};

		await create({ body: mockBody, config });

		expect(jest.spyOn(RestClient, 'fetch')).toHaveBeenCalledWith('/v1/orders', expect.objectContaining({
			body: JSON.stringify(mockBody),
		}));
	});
});



describe('Create Order', () => {
	test('should support payment_method.id = "boleto" in request and response', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			total_amount: '1000.00',
			external_reference: 'ext_ref_1234',
			transactions: {
				payments: [
					{
						amount: '1000.00',
						payment_method: {
							id: 'boleto',
							type: 'ticket',
						},
					},
				],
			},
			payer: {
				email: createEmailTestUser(),
			},
			additional_info: {
				payer: {
					authentication_type: 'senha',
				}
			}
		};
		const mockCreate: OrderCreateClient = {
			body: mockBody,
			config
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch');

		(RestClient.fetch as jest.Mock).mockResolvedValue({
			transactions: {
				payments: [
					{
						payment_method: {
							id: 'boleto',
							type: 'ticket'
						}
					}
				]
			},
			status: 'processed'
		});

		const response = await create(mockCreate);

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			{
				body: JSON.stringify(mockBody),
				headers: {
					Authorization: 'Bearer access_token'
				},
				method: 'POST',
				timeout: 5000
			}
		);

		expect(response.transactions.payments[0].payment_method.id).toBe('boleto');
	});
});

describe('Create Order', () => {
	test('should support capture_mode = "automatic_async" in request and response', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			total_amount: '1000.00',
			capture_mode: 'automatic_async',
			external_reference: 'ext_ref_1234',
			transactions: {
				payments: [
					{
						amount: '1000.00',
						payment_method: {
							id: 'master',
							type: 'credit_card',
							token: 'card_token',
							installments: 1
						},
					},
				],
			},
			payer: {
				email: createEmailTestUser(),
			},
			additional_info: {
				payer: {
					authentication_type: 'senha',
				}
			}
		};

		const mockCreate: OrderCreateClient = {
			body: mockBody,
			config
		};

		const spyFetch = jest.spyOn(RestClient, 'fetch');

		(RestClient.fetch as jest.Mock).mockResolvedValue({
			capture_mode: 'automatic_async',
			status: 'processed'
		});

		const response = await create(mockCreate);

		expect(spyFetch).toHaveBeenCalledWith(
			'/v1/orders',
			{
				body: JSON.stringify(mockBody),
				headers: {
					Authorization: 'Bearer access_token'
				},
				method: 'POST',
				timeout: 5000
			}
		);

		expect(response.capture_mode).toBe('automatic_async');
	});
});

describe('Create Order', () => {
	test('should support additional_info.payer.authentication_type in request', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody = {
			type: 'online',
			total_amount: '1000.00',
			external_reference: 'ext_ref_1234',
			transactions: {
				payments: [
					{
						amount: '1000.00',
						payment_method: {
							id: 'master',
							type: 'credit_card',
							token: 'card_token',
							installments: 1
						}
					}
				]
			},
			payer: {
				email: createEmailTestUser(),
			},
			additional_info: {
				payer: {
					authentication_type: 'senha',
				}
			}
		};

		const mockCreate = {
			body: mockBody,
			config
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch');
		(RestClient.fetch as jest.Mock).mockResolvedValue({ status: 'processed' });

		await create(mockCreate);

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			expect.objectContaining({ body: expect.stringContaining('"authentication_type":"senha"')
			})
		);
	});
});

describe('Create Order — Checkout PRO', () => {
	test('should create a Checkout PRO order with type="online" and processing_mode="manual"', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			processing_mode: 'manual',
			capture_mode: 'automatic',
			total_amount: '500.00',
			external_reference: 'ORDER-1234',
			description: 'Travel package SAO-RIO',
			expiration_time: 'P1D',
			payer: {
				email: createEmailTestUser(),
				first_name: 'John',
				last_name: 'Smith',
			},
			config: {
				statement_descriptor: 'MYSTORE',
				online: {
					success_url: 'https://example.com/success',
					failure_url: 'https://example.com/failure',
					pending_url: 'https://example.com/pending',
					auto_return: 'approved',
				},
				payment_method: {
					max_installments: 12,
					not_allowed_ids: ['amex'],
					not_allowed_types: ['ticket'],
				},
			},
			items: [
				{
					title: 'Flight SAO-RIO',
					unit_price: '500.00',
					quantity: 1,
				}
			],
		};

		const spyFetch = jest.spyOn(RestClient, 'fetch');
		(RestClient.fetch as jest.Mock).mockResolvedValue({
			id: 'ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9',
			type: 'online',
			processing_mode: 'manual',
			status: 'created',
			checkout_url: 'https://www.mercadopago.com/checkout/v1/redirect?order_id=ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9',
			client_token: 'eyJhbGciOiJSUzI1NiIs...',
			currency: 'BRL',
		});

		const response = await create({ body: mockBody, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders', {
			body: JSON.stringify(mockBody),
			headers: { Authorization: 'Bearer access_token' },
			method: 'POST',
			timeout: 5000,
		});

		expect(response.checkout_url).toBe('https://www.mercadopago.com/checkout/v1/redirect?order_id=ORDTST01KS5AJ6HTK2HRQ3XJ3C2JCKP9');
		expect(response.client_token).toBe('eyJhbGciOiJSUzI1NiIs...');
		expect(response.status).toBe('created');
		expect(response.processing_mode).toBe('manual');
	});
	test('should support config.online.tracks with google_ad and facebook_ad pixels', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			processing_mode: 'manual',
			total_amount: '100.00',
			payer: { email: createEmailTestUser() },
			config: {
				online: {
					success_url: 'https://example.com/success',
					tracks: [
						{
							type: 'google_ad',
							values: { conversion_id: '111', conversion_label: 'LABEL' }
						},
						{
							type: 'facebook_ad',
							values: { pixel_id: '222' }
						}
					]
				}
			}
		};

		const spyFetch = jest.spyOn(RestClient, 'fetch');
		(RestClient.fetch as jest.Mock).mockResolvedValue({ status: 'created' });

		await create({ body: mockBody, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			expect.objectContaining({
				body: expect.stringContaining('"conversion_id":"111"')
			})
		);
		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			expect.objectContaining({
				body: expect.stringContaining('"pixel_id":"222"')
			})
		);
	});
	test('should support config.payment_method.installments.interest_free with range type', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			processing_mode: 'manual',
			total_amount: '500.00',
			payer: { email: createEmailTestUser() },
			config: {
				payment_method: {
					max_installments: 12,
					installments: {
						interest_free: {
							type: 'range',
							values: [2, 6]
						}
					}
				}
			}
		};

		const spyFetch = jest.spyOn(RestClient, 'fetch');
		(RestClient.fetch as jest.Mock).mockResolvedValue({
			status: 'created',
			config: {
				payment_method: {
					max_installments: 12,
					installments: { interest_free: { type: 'range', values: [2, 6] } }
				}
			}
		});

		const response = await create({ body: mockBody, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			expect.objectContaining({
				body: expect.stringContaining('"interest_free"')
			})
		);
		expect(response.config.payment_method.installments.interest_free.type).toBe('range');
		expect(response.config.payment_method.installments.interest_free.values).toEqual([2, 6]);
	});
	test('should support shipment with mode, cost, and full address including floor and apartment', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token', options: { timeout: 5000 } });
		const mockBody: CreateOrderRequest = {
			type: 'online',
			processing_mode: 'manual',
			total_amount: '515.00',
			payer: { email: createEmailTestUser() },
			shipment: {
				mode: 'custom',
				local_pickup: false,
				cost: '15.00',
				free_shipping: false,
				free_methods: [{ id: 73328 }],
				address: {
					zip_code: '01310-100',
					street_name: 'Av. Paulista',
					street_number: '1000',
					floor: '3',
					apartment: 'B',
					neighborhood: 'Bela Vista',
					city: 'São Paulo',
				}
			}
		};

		const spyFetch = jest.spyOn(RestClient, 'fetch');
		(RestClient.fetch as jest.Mock).mockResolvedValue({ status: 'created' });

		await create({ body: mockBody, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			expect.objectContaining({
				body: expect.stringContaining('"floor":"3"')
			})
		);
		expect(spyFetch).toHaveBeenCalledWith('/v1/orders',
			expect.objectContaining({
				body: expect.stringContaining('"apartment":"B"')
			})
		);
	});
});

describe('Create Order — Checkout API variants', () => {
	test('serializes checkout location, callback and 3DS settings', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const body: CreateOrderRequest = {
			type: 'online',
			total_amount: '100.00',
			config: {
				location: { state_id: 'BR-SP' },
				online: {
					callback_url: 'https://merchant.example/pse/return',
					transaction_security: { validation: 'on_fraud_risk', liability_shift: 'required' },
				},
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch');

		await create({ body, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders', expect.objectContaining({
			body: JSON.stringify(body),
		}));
		expect(JSON.parse(JSON.stringify(body))).toMatchObject({
			config: {
				location: { state_id: 'BR-SP' },
				online: {
					callback_url: 'https://merchant.example/pse/return',
					transaction_security: { validation: 'on_fraud_risk', liability_shift: 'required' },
				},
			},
		});
	});

	test('serializes Point terminal configuration', async () => {
		const config = new MercadoPagoConfig({ accessToken: 'access_token' });
		const body: CreateOrderRequest = {
			type: 'point',
			total_amount: '100.00',
			config: {
				point: {
					terminal_id: 'terminal-1',
					screen_time: 'PT30S',
					print_on_terminal: 'no_ticket',
					ticket_number: 'ticket-1',
				},
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch');

		await create({ body, config });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders', expect.objectContaining({
			body: JSON.stringify(body),
		}));
		expect(JSON.parse(JSON.stringify(body))).toMatchObject({ config: { point: {
			terminal_id: 'terminal-1',
			screen_time: 'PT30S',
			print_on_terminal: 'no_ticket',
			ticket_number: 'ticket-1',
		} } });
	});
});

describe('Create Order — QR responses', () => {
	test('returns typed QR configuration and payment fields through the public create method', async () => {
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const body: CreateOrderRequest = { type: 'qr', total_amount: '100.00' };
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 201, headers: { 'content-type': ['application/json'] } },
			id: 'ORD00001111222233334444555566',
			type: 'qr',
			status: 'created',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'dynamic' } },
			transactions: { payments: [{ id: 'PAY01J67CQQH5904WDBVZEM4JMEP3', amount: '100.00', status: 'created', status_detail: 'ready_to_process' }] },
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await order.create({ body });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders', expect.objectContaining({
			method: 'POST',
			body: JSON.stringify(body),
		}));
		expect(result.config?.qr?.external_pos_id).toBe('EXTERNALPOS019285');
		expect(result.config?.qr?.mode).toBe('dynamic');
		expect(result.transactions?.payments?.[0].status_detail).toBe('ready_to_process');
	});

	test('returns typed QR CA cash-out status details and additional information', async () => {
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const body: CreateOrderRequest = { type: 'qr', total_amount: '125.00' };
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 201, headers: { 'content-type': ['application/json'] } },
			id: 'ORD00001111222233334444555567',
			type: 'qr',
			status: 'created',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'hybrid' } },
			transactions: {
				payments: [{ amount: '100.00', status: 'created', status_detail: 'ready_to_process' }],
				cash_outs: [{
					id: 'CAS01J67CQQH5904WDBVZEM4JMEP3',
					amount: '25.00',
					status: 'created',
					status_detail: 'ready_to_process',
					additional_info: { agency_type: 'AGTEC' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await order.create({ body });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders', expect.objectContaining({
			method: 'POST',
			body: JSON.stringify(body),
		}));
		expect(result.config?.qr?.mode).toBe('hybrid');
		expect(result.transactions?.cash_outs?.[0].amount).toBe('25.00');
		expect(result.transactions?.cash_outs?.[0].status_detail).toBe('ready_to_process');
		expect(result.transactions?.cash_outs?.[0].additional_info).toEqual({ agency_type: 'AGTEC' });
	});

	test('keeps QR CA cash-outs in the typed create response rather than the request body', async () => {
		const order = new Order(new MercadoPagoConfig({ accessToken: 'access_token' }));
		const body: CreateOrderRequest = { type: 'qr', total_amount: '125.00' };
		const mockOrderResponse: OrderResponse = {
			api_response: { status: 201, headers: { 'content-type': ['application/json'] } },
			id: 'ORD00001111222233334444555568',
			type: 'qr',
			status: 'created',
			config: { qr: { external_pos_id: 'EXTERNALPOS019285', mode: 'dynamic' } },
			transactions: {
				payments: [{ amount: '100.00', status_detail: 'ready_to_process', discounts: [{ type: 'coupon' }] }],
				cash_outs: [{
					id: 'CAS01J67CQQH5904WDBVZEM4JMEP3',
					amount: '25.00',
					status: 'created',
					status_detail: 'ready_to_process',
					additional_info: { agency_type: 'AGTEC' },
				}],
			},
		};
		const spyFetch = jest.spyOn(RestClient, 'fetch').mockResolvedValue(mockOrderResponse);

		const result = await order.create({ body });

		expect(spyFetch).toHaveBeenCalledWith('/v1/orders', expect.objectContaining({
			method: 'POST',
			body: JSON.stringify(body),
		}));
		expect(JSON.parse(JSON.stringify(body))).not.toHaveProperty('transactions.cash_outs');
		expect(result.api_response.headers).toEqual({ 'content-type': ['application/json'] });
		expect(result.config?.qr?.mode).toBe('dynamic');
		expect(result.transactions?.payments?.[0].discounts).toEqual([{ type: 'coupon' }]);
		expect(result.transactions?.cash_outs?.[0].status_detail).toBe('ready_to_process');
		expect(result.transactions?.cash_outs?.[0].additional_info).toEqual({ agency_type: 'AGTEC' });
	});
});
