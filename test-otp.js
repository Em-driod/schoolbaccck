// Test script to save an OTP
const fetch = require('node-fetch');

async function testSaveOtp() {
    try {
        const response = await fetch('http://localhost:5000/api/save-otp', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                otp: '123456',
                username: 'testuser'
            }),
        });

        const data = await response.json();
        console.log('Response Status:', response.status);
        console.log('Response Data:', data);

        if (response.ok) {
            console.log('✅ OTP saved successfully!');
            console.log('Now check your database immediately (within 5 minutes) for the "otps" collection');
        } else {
            console.log('❌ Failed to save OTP');
        }
    } catch (error) {
        console.error('Error:', error.message);
        console.log('Make sure the server is running on port 5000');
    }
}

testSaveOtp();
