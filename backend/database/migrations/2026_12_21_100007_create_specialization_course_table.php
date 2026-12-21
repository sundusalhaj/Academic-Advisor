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
        Schema::create('specialization_course', function (Blueprint $table) {
            $table->unsignedInteger('specialization_id');
            $table->unsignedInteger('course_id');

            $table->primary(['specialization_id', 'course_id']);
            $table->foreign('specialization_id')->references('specialization_id')->on('specialization')->cascadeOnDelete();
            $table->foreign('course_id')->references('course_id')->on('course')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('specialization_course');
    }
};
