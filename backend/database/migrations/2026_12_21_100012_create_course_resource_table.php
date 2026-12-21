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
        Schema::create('course_resource', function (Blueprint $table) {
            $table->unsignedInteger('course_id');
            $table->unsignedInteger('resource_id');

            $table->primary(['course_id', 'resource_id']);
            $table->foreign('course_id')->references('course_id')->on('course')->cascadeOnDelete();
            $table->foreign('resource_id')->references('resource_id')->on('learning_resource')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('course_resource');
    }
};
