require('dotenv').config();
const express = require('express');
const cors =require('cors');
const axios = require('axios'); 
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());


// POST endpoint to receive contact form data
app.post("/send", async(req,res)=>{
  const {name, email,message} = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({error: "All fields are required"});
  }
  try {
    // Configure Nodemailer
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    //Email options
    const mailOptions={
      from: email,
      to: process.env.EMAIL_USER,
      subject: `New Contact Form Submission from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
    };

    //Send email
    await transporter.sendMail(mailOptions);
    res.json({message: "Form submitted successfully"});
  } catch (error){
    console.error(error);
    res.status(500).json({error: "Failed to submit"});
  }
});


app.post('/api/kickstart-submit', async (req, res) => {
  console.log('Received kickstart form submission...');
  
  try {
    const {
      "biz-name": bizName,
      "biz-desc": bizDesc,
      audience,
      services,
      goals
    } = req.body;

    if (!bizName || !bizDesc) {
      return res.status(400).json({ 
        success: false, 
        message: 'Business Name and Description are required.' 
      });
    }

    
    const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;

    if (!n8nWebhookUrl) {
      console.error('N8N_WEBHOOK_URL is not set in .env file.');
      return res.status(500).json({ 
        success: false, 
        message: 'Server configuration error.' 
      });
    }

    
    const n8nResponse = await axios.post(n8nWebhookUrl, req.body, {
      headers: { 'Content-Type': 'application/json' }
    });

    
    console.log('Received response from n8n:', n8nResponse.data);
    res.status(200).json({
      success: true,
      n8nResponse: n8nResponse.data 
    });

  } catch (error) {
    console.error('Error in /api/kickstart-submit:', error.message);

    if (error.response) {
      res.status(error.response.status).json({
        success: false,
        message: 'Error received from n8n service.',
        details: error.response.data
      });
    } else if (error.request) {
      res.status(503).json({
        success: false,
        message: 'The n8n service is currently unavailable. Please try again later.'
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'An internal server error occurred.'
      });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});