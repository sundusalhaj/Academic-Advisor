<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'university_id' => ['required', 'string', 'max:20', Rule::unique('student_profile', 'university_id')],
            'full_name' => ['required', 'string', 'max:100'],
            'academic_year' => ['required', 'integer', 'between:1,5'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'password_confirmation' => ['required', 'string'],
            'student_card_image' => ['required', 'image', 'mimes:jpg,jpeg,png', 'max:4096'],
            'email' => ['nullable', 'email', 'max:255', Rule::unique('user_account', 'email')],
        ];
    }

    public function messages(): array
    {
        return [
            'university_id.unique' => 'الرقم الجامعي مسجل مسبقاً',
            'email.unique' => 'البريد الإلكتروني مسجل مسبقاً',
            'student_card_image.max' => 'يجب ألا يتجاوز حجم صورة البطاقة الجامعية 4 ميغابايت.',
        ];
    }
}
