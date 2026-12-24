<?php

namespace App\Exceptions;

use App\Models\User;
use Exception;
use Illuminate\Http\JsonResponse;

class ApiException extends Exception
{
    public function __construct(
        string $message,
        public readonly string $errorCode,
        public readonly int $status,
        public readonly array $extra = [],
    ) {
        parent::__construct($message);
    }

    public static function forbidden(): self
    {
        return new self('ليس لديك صلاحية للقيام بهذا الإجراء', 'forbidden', 403);
    }

    public static function accountNotApproved(User $user): self
    {
        return $user->account_status === User::STATUS_REJECTED
            ? new self('تم رفض طلب إنشاء حسابك', 'account_rejected', 403)
            : new self('حسابك بانتظار موافقة المدير', 'account_pending', 403);
    }

    public static function profileIncomplete(array $missing): self
    {
        return new self('يرجى استكمال بياناتك الأكاديمية أولاً', 'profile_incomplete', 409, ['missing' => $missing]);
    }

    public static function noEligibleCourses(): self
    {
        return new self('لا توجد مقررات متاحة لإضافتها إلى الخطة حالياً', 'no_eligible_courses', 409);
    }

    public static function courseNotPassed(): self
    {
        return new self('يمكنك تقييم المقررات التي نجحت بها فقط', 'course_not_passed', 409);
    }

    public static function inUse(string $name, array $usage, array $labels): self
    {
        $details = implode('، ', array_map(
            fn (string $label, int $count) => "{$label} ({$count})",
            $labels,
            $usage,
        ));

        return new self("لا يمكن حذف {$name} لوجود بيانات مرتبطة به: {$details}.", 'in_use', 409, ['usage' => $usage]);
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'code' => $this->errorCode,
            ...$this->extra,
        ], $this->status);
    }
}
