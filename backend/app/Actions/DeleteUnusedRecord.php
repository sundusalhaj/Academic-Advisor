<?php

namespace App\Actions;

use App\Exceptions\ApiException;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class DeleteUnusedRecord
{
    public function handle(Model $record, string $name, array $usedBy): void
    {
        DB::transaction(function () use ($record, $name, $usedBy) {
            $record->newQuery()->lockForUpdate()->findOrFail($record->getKey());

            $usage = array_filter(array_map(
                fn (array $dependency) => $record->{$dependency['relation']}()->count(),
                $usedBy,
            ));

            if ($usage !== []) {
                throw ApiException::inUse($name, $usage, array_map(
                    fn (string $key) => $usedBy[$key]['label'],
                    array_keys($usage),
                ));
            }

            $record->delete();
        });
    }
}
