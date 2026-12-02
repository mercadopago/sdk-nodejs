import { MercadoPagoConfig } from '@src/mercadoPagoConfig';
import { Order } from '.';
import type { CreateOrderRequest } from './create/types';
import type { OrderResponse } from './commonTypes';

describe('Orders public contract across channels', () => {
	afterEach(() => jest.restoreAllMocks());

	test('sends a typed split and retains receiver allocation in the HTTP response', async () => {
		const body: CreateOrderRequest = {
			type: 'online', total_amount: '500.00', processing_mode: 'automatic',
			config: { split_rules: { amount_type: 'fixed' } },
			splits: [
				{ receiver_id: 'owner-id', receiver_type: 'owner', amount: '350.00', description: 'Owner' },
				{ receiver_id: 'consent-id', receiver_type: 'partner', amount: '150.00', description: 'Partner' },
			],
		};
		const payload: Omit<OrderResponse, 'api_response'> = {
			id: 'ORD-SPLIT', config: { split_rules: body.config.split_rules }, splits: body.splits,
		};
		const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(payload), {
			status: 201, headers: { 'x-request-id': 'split-request' },
		}));
		const order = new Order(new MercadoPagoConfig({ accessToken: 'contract-test' }));
		const result = await order.create({ body });
		expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual(body);
		expect(result.splits?.[1].receiver_type).toBe('partner');
		expect(result.splits?.[1].amount).toBe('150.00');
		expect(result.config?.split_rules?.amount_type).toBe('fixed');
		const requestIds: string[] = result.api_response.headers['x-request-id'];
		expect(requestIds).toEqual(['split-request']);
	});

	test('sends QR discounts, taxes, cash-out details and shipping without dropping fields', async () => {
		const body: CreateOrderRequest = {
			type: 'qr', total_amount: '50.00',
			config: { qr: { external_pos_id: 'POS-CONTRACT', mode: 'dynamic' } },
			taxes: [{ payer_condition: 'consumer', type: 'IVA', value: '1.00' }],
			discounts: { payment_methods: [{ type: 'account_money', new_total_amount: '45.00' }] },
			transactions: { cash_outs: [{ amount: '25.00', additional_info: {
				agency_type: 'agency', bank_service_code: 'cash', external_cashier_id: 123, fixed_amount: true,
			} }] },
			shipment: {
				mode: 'custom', cost: '0.00', local_pickup: false, free_shipping: true,
				free_methods: [{ id: 1 }], address: { street_name: 'Test', street_number: '1',
					zip_code: '1000', floor: '2', apartment: 'B', neighborhood: 'Test', city: 'City',
					state: 'State', complement: 'Unit', country: 'AR', city_name: 'City', state_name: 'State' },
			},
		};
		const payload: Omit<OrderResponse, 'api_response'> = {
			id: 'ORD-QR', shipment: body.shipment, config: { qr: body.config.qr }, taxes: body.taxes, discounts: body.discounts,
			transactions: { cash_outs: [{ id: 'CASH-1', reference_id: 'REF-1', amount: '25.00',
				status: 'processed', status_detail: 'accredited', additional_info: body.transactions.cash_outs[0].additional_info }] },
		};
		const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(payload), { status: 201 }));
		const order = new Order(new MercadoPagoConfig({ accessToken: 'contract-test' }));
		const result = await order.create({ body });
		expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual(body);
		expect(result.config?.qr?.mode).toBe('dynamic');
		expect(result.shipment?.address?.apartment).toBe('B');
		expect(result.discounts?.payment_methods?.[0].new_total_amount).toBe('45.00');
		expect(result.taxes?.[0].value).toBe('1.00');
		expect(result.transactions?.cash_outs?.[0].reference_id).toBe('REF-1');
		expect(result.transactions?.cash_outs?.[0].additional_info?.external_cashier_id).toBe(123);
	});

	test('reads channel-specific card digits alongside cardholder and expiration details', async () => {
		const payload: Omit<OrderResponse, 'api_response'> = {
			id: 'ORD-CARD', transactions: { payments: [{ card: {
				id: 'CARD-1', first_digits: '503175', last_digits: '0604',
				first_six_digits: '503175', last_four_digits: '0604', expiration_month: 11, expiration_year: 2030,
				cardholder: { name: 'APRO', identification: { type: 'DNI', number: '12345678' } },
			} }] },
		};
		jest.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(payload), { status: 200 }));
		const order = new Order(new MercadoPagoConfig({ accessToken: 'contract-test' }));
		const result = await order.get({ id: payload.id });
		const card = result.transactions?.payments?.[0].card;
		expect(card?.id).toBe('CARD-1');
		expect(card?.first_digits).toBe(card?.first_six_digits);
		expect(card?.last_digits).toBe(card?.last_four_digits);
		expect(card?.expiration_month).toBe(11);
		expect(card?.expiration_year).toBe(2030);
		expect(card?.cardholder?.identification?.number).toBe('12345678');
	});
});
