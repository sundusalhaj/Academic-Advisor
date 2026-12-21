<?php

namespace App\Exceptions;

use App\Models\User;
use Exception;
use Illuminate\Http\JsonResponse;

/**
 * An expected API error with an Arabic message and a machine-readable code,
 * rendered as `{ "message": "...", "code": "...", ...extra }`.
 */
class ApiException extends Exception
{
    /**
     * @param  array<string, mixed>  $extra
     */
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

    /**
     * The account exists but cannot be used yet (pending) or anymore (rejected).
     */
    public static function accountNotApproved(User $user): self
    {
        return $user->account_status === User::STATUS_REJECTED
            ? new self('تم رفض طلب إنشاء حسابك', 'account_rejected', 403)
            : new self('حسابك بانتظار موافقة المدير', 'account_pending', 403);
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
