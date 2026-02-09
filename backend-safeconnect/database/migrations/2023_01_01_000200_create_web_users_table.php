<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateWebUsersTable extends Migration
{
    public function up()
    {
        Schema::create('web_users', function (Blueprint $table) {
            $table->id();
            $table->string('full_name');
            $table->string('email')->unique();
            $table->string('password');
            $table->enum('role', ['admin', 'agency']);
            $table->unsignedBigInteger('agency_id')->nullable();
            $table->timestamps();

            $table->foreign('agency_id')
                ->references('id')->on('agencies')
                ->nullOnDelete();
        });
    }

    public function down()
    {
        Schema::dropIfExists('web_users');
    }
}
