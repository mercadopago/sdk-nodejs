/**
 * Types for simulating a Point order's final status.
 *
 * @module clients/order/events/types
 */

import type { MercadoPagoConfig } from '@src/mercadoPagoConfig';
import type { ApiResponse, Options } from '@src/types';

/**
 * Request body for `POST /v1/orders/{order_id}/events`.
 * Only test-credential orders can have their final status simulated.
 * `status_detail` and `payment_method_id` are available only for processed
 * or failed simulations. `installments` is available only with credit_card;
 * the API requires a positive integer when it is supplied.
 */
export declare type OrderEventsRequest = (
  | {
    status: 'processed';
    status_detail?: 'accredited';
    payment_method_id?: OrderEventsPaymentMethodId;
  }
  | {
    status: 'failed';
    status_detail?: OrderEventsFailureReason;
    payment_method_id?: OrderEventsPaymentMethodId;
  }
  | {
    status: 'canceled' | 'expired' | 'refunded' | 'action_required';
    status_detail?: never;
    payment_method_id?: never;
  }
) & (
  | {
    payment_method_type: 'credit_card';
    /** Positive integer (at least 1); only available for credit cards. */
    installments?: number;
  }
  | {
    payment_method_type?: 'debit_card' | 'qr' | 'voucher_card';
    installments?: never;
  }
);

/** Card brands and payment method identifiers documented for event simulation. */
export declare type OrderEventsPaymentMethodId =
  | 'amex' | 'master' | 'visa' | 'debmaster' | 'debvisa'
  | 'argencard' | 'cabal' | 'cencosud' | 'cmr' | 'diners'
  | 'naranja' | 'debcabal' | 'elo' | 'hipercard' | 'voucher_card';

/** Failure details available only when simulating a failed payment. */
export declare type OrderEventsFailureReason =
  | 'bad_filled_card_data' | 'required_call_for_authorize' | 'card_disabled'
  | 'high_risk' | 'insufficient_amount' | 'invalid_installments'
  | 'max_attempts_exceeded' | 'rejected_other_reason' | 'processing_error';

/** Internal parameters for the order events REST operation. */
export declare type OrderEventsClient = {
  /** Identifier of the order whose status will be simulated. */
  id: string;
  /** JSON body describing the final status to simulate. */
  body: OrderEventsRequest;
  /** SDK configuration including the access token and HTTP options. */
  config: MercadoPagoConfig;
};

/** Public input for the order events operation. */
export declare type OrderEventsData = {
  /** Identifier of the order whose status will be simulated. */
  id: string;
  /** JSON body describing the final status to simulate. */
  body: OrderEventsRequest;
  /** Per-call request options. */
  requestOptions?: Options;
};

/** A successful simulation returns 204 No Content, with only SDK HTTP metadata. */
export declare interface OrderEventsResponse extends ApiResponse {}

/** Final Point order statuses accepted by the event simulation request. */
export declare type OrderEventsStatus = OrderEventsRequest['status'];
