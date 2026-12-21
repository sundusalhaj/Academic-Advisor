<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('skill_resource', function (Blueprint $table) {
            $table->unsignedInteger('skill_id');
            $table->unsignedInteger('resource_id');

            $table->primary(['skill_id', 'resource_id']);
            $table->foreign('skill_id')->references('skill_id')->on('skill')->cascadeOnDelete();
            $table->foreign('resource_id')->references('resource_id')->on('learning_resource')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('skill_resource');
    }
};
