<?php
// PayPal configuration for Relm of Shellz
// Reads credentials from environment variables and provides a helper
// to fetch an OAuth access token for PayPal API requests.

define('PAYPAL_SANDBOX', getenv('ENVIRONMENT') === 'sandbox');
define('PAYPAL_CLIENT_ID', getenv('CLIENT_ID'));
define('PAYPAL_CLIENT_SECRET', getenv('CLIENT_SECRET'));

function get_paypal_api_base()
{
	return PAYPAL_SANDBOX
		? 'https://api-m.sandbox.paypal.com'
		: 'https://api-m.paypal.com';
}

function get_paypal_access_token()
{
	$auth = (PAYPAL_CLIENT_ID ?? '') . ':' . (PAYPAL_CLIENT_SECRET ?? '');
	$apiBase = get_paypal_api_base();

	$ch = curl_init("{$apiBase}/v1/oauth2/token");
	curl_setopt_array($ch, [
		CURLOPT_POST => true,
		CURLOPT_RETURNTRANSFER => true,
		CURLOPT_HTTPHEADER => [
			'Authorization: Basic ' . base64_encode($auth),
			'Content-Type: application/x-www-form-urlencoded'
		],
		CURLOPT_POSTFIELDS => 'grant_type=client_credentials'
	]);

	$responseRaw = curl_exec($ch);
	$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
	curl_close($ch);

	$response = json_decode($responseRaw, true);
	return $response['access_token'] ?? null;
}

// End of config.php

