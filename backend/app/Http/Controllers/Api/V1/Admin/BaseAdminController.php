<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Api\V1\BaseApiController;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

abstract class BaseAdminController extends BaseApiController
{
    protected function ensureAdmin(Request $request, ?string $permission = null): ?JsonResponse
    {
        $user = $request->user();
        if (! $user || ! $user->isAdmin()) {
            return $this->errorResponse('Super Admin access required.', null, 403);
        }

        if ($permission && ! $user->hasPermission($permission)) {
            return $this->errorResponse("You do not have permission to access '{$permission}'.", null, 403);
        }

        return null;
    }
}
