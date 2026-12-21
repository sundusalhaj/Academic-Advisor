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
        Schema::create('career_path_evaluation', function (Blueprint $table) {
            $table->increments('evaluation_id');
            $table->unsignedInteger('user_id');
            $table->unsignedInteger('career_path_id');
            $table->text('comment');
            $table->timestamp('created_at')->nullable()->useCurrent();

            $table->foreign('user_id')->references('user_id')->on('student_profile')->cascadeOnDelete();
            $table->foreign('career_path_id')->references('career_path_id')->on('career_path')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('career_path_evaluation');
    }
};
