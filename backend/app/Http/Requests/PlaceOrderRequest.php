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
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.product_variant_id' => 'nullable|exists:product_variants,id',
            'delivery_latitude' => 'nullable|numeric',
            'delivery_longitude' => 'nullable|numeric',
            // Fuel-specific validation
            'fuel_grade' => 'required_if:service,fuel|nullable|string|in:petrol_93,petrol_95,diesel,paraffin',
        ];
    }

    public function messages(): array
    {
        return [
            'service.in' => 'Service must be grocery, express, nxiba, fuel or homeware.',
            'service_group.in' => 'Service group must be main or nxiba.',
            'pickup_point.in' => 'Pickup point must be store_counter, express_counter or fuel_pump.',
            'fulfilment_method.in' => 'Fulfilment method must be delivery or pickup.',
            'payment_method.in' => 'Payment method must be card or cash_on_delivery.',
            'fuel_grade.in' => 'Fuel grade must be petrol_93, petrol_95, diesel or paraffin.',
            'fuel_grade.required_if' => 'Fuel grade is required for fuel service.',
        ];
    }
}
