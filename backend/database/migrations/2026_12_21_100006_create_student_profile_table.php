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
        Schema::create('student_profile', function (Blueprint $table) {
            $table->unsignedInteger('user_id')->primary();
            $table->string('university_id', 20)->unique();
            $table->string('full_name', 100);
            $table->string('student_card_image', 255);
            $table->integer('academic_year');
            $table->decimal('gpa', 3, 2)->nullable();
            $table->unsignedInteger('specialization_id')->nullable();
            $table->unsignedInteger('career_path_id')->nullable();

            $table->foreign('user_id')->references('user_id')->on('user_account')->cascadeOnDelete();
            $table->foreign('specialization_id')->references('specialization_id')->on('specialization')->nullOnDelete();
            $table->foreign('career_path_id')->references('career_path_id')->on('career_path')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_profile');
    }
};
