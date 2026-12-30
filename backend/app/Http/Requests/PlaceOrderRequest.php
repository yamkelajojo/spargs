<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PlaceOrderRequest extends FormRequest
{
    /**
     * Only customer accounts shop. Staff accounts (owner, manager, logistics
     * officer, developer) operate the platform and must never place customer
     * orders, whatever client they sign in from.
     */
    public function authorize(): bool
    {
        return ! ($this->user()?->hasAnyRole('store_owner', 'store_manager', 'logistics_officer', 'developer') ?? false);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            // Pickup is collected from a chosen store; delivery resolves
            // the fulfilment store from the coordinates instead.
            'store_id' => 'required_if:fulfilment_method,pickup|nullable|integer|exists:stores,id',
            'service' => 'nullable|string|in:grocery,express,nxiba,fuel,homeware',
            // Optional: orders.service_group defaults to 'main' and no
            // client is required to send it.
            'service_group' => 'sometimes|string|in:main,nxiba',
            'pickup_point' => 'nullable|string|in:store_counter,express_counter,fuel_pump',
            'fulfilment_method' => 'nullable|string|in:delivery,pickup',
            'payment_method' => 'nullable|string|in:card,ozow,payfast,cash_on_delivery',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1|max:8',
            // Delivery needs a destination for dispatch; pickup needs the
            // store the customer will collect from. The coordinates back the
            // address (checkout resolves the fulfilment store from them).
            'delivery_address' => 'required_unless:fulfilment_method,pickup|string|max:500',
            'delivery_latitude' => 'required_unless:fulfilment_method,pickup|numeric|between:-90,90',
            'delivery_longitude' => 'required_unless:fulfilment_method,pickup|numeric|between:-180,180',
            'delivery_notes' => 'nullable|string|max:1000',
            // Checkout age confirmation for age-restricted lines (Sella
            // alcohol). Enforced again in OrderIntake against the real
            // products, never trusted from the client alone.
            'age_confirmed' => 'nullable|boolean',
            // Optional promotion code: redeemed atomically by this order.
            'promotion_code' => 'nullable|string|max:50',
            // Optional client-generated key: retries replay the original order.
            'idempotency_key' => 'nullable|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'items.required' => 'At least one item is required.',
            'items.min' => 'At least one item is required.',
            'items.*.product_id.required' => 'Each item must reference a product.',
            'items.*.product_id.exists' => 'One or more products are not available.',
            'items.*.quantity.required' => 'Quantity is required for each item.',
            'items.*.quantity.min' => 'Quantity must be at least 1.',
            'items.*.quantity.max' => 'Maximum quantity per item is 8.',
            'delivery_address.required' => 'Delivery address is required.',
            'delivery_address.max' => 'Delivery address must not exceed 500 characters.',
            'delivery_latitude.required' => 'Delivery latitude is required.',
            'delivery_latitude.between' => 'Delivery latitude must be between -90 and 90.',
            'delivery_longitude.required' => 'Delivery longitude is required.',
            'delivery_longitude.between' => 'Delivery longitude must be between -180 and 180.',
            'delivery_notes.max' => 'Delivery notes must not exceed 1000 characters.',
            'payment_method.in' => 'Choose cash on delivery, card, Ozow, or PayFast.',
            'fulfilment_method.in' => 'Fulfilment must be either delivery or pickup.',
            'store_id.required_if' => 'Please choose a store for pickup.',
            'store_id.exists' => 'The selected store does not exist.',
        ];
    }
}
