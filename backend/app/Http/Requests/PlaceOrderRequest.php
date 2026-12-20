<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PlaceOrderRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'store_id' => 'required|exists:stores,id',
            'service' => 'required|string|in:grocery,express,nxiba,fuel,homeware',
            'service_group' => 'required|string|in:main,nxiba',
            'pickup_point' => 'nullable|string|in:store_counter,express_counter,fuel_pump',
            'fulfilment_method' => 'required|string|in:delivery,pickup',
            'payment_method' => 'required|string|in:card,cash_on_delivery',
            'items' => 'required|array',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1|max:8',
            'fulfilment_method' => 'nullable|in:delivery,pickup',
            'service' => 'nullable|in:grocery,nxiba',
            'pickup_point' => 'nullable|in:store_counter',
            // Delivery needs a destination for dispatch; pickup needs the
            // store the customer will collect from. The coordinates back the
            // address (checkout resolves the fulfilment store from them).
            'store_id' => 'required_if:fulfilment_method,pickup|nullable|integer|exists:stores,id',
            'delivery_address' => 'required_unless:fulfilment_method,pickup|string|max:500',
            'delivery_latitude' => 'required_unless:fulfilment_method,pickup|numeric|between:-90,90',
            'delivery_longitude' => 'required_unless:fulfilment_method,pickup|numeric|between:-180,180',
            'delivery_notes' => 'nullable|string|max:1000',
            'payment_method' => 'nullable|in:cash_on_delivery,card',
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
            'payment_method.in' => 'Choose cash on delivery or card.',
            'fulfilment_method.in' => 'Fulfilment must be either delivery or pickup.',
            'store_id.required_if' => 'Please choose a store for pickup.',
            'store_id.exists' => 'The selected store does not exist.',
        ];
    }
}
